import type { NextFunction, Request, Response } from "express";
import * as Sentry from "@sentry/node";
import { ZodError } from "zod";
import { Prisma } from "@looksbay/db";
import { AppError } from "../lib/errors.js";
import { logger } from "../logger.js";

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(AppError.notFound("Route not found"));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.status).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.fields ? { fields: err.fields } : {}),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    const fields: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
      const existing = fields[key] ?? [];
      existing.push(issue.message);
      fields[key] = existing;
    }
    res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        fields,
      },
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json({
        success: false,
        error: {
          code: "CONFLICT",
          message: "A record with this unique value already exists",
        },
      });
      return;
    }
    if (err.code === "P2025") {
      res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Requested record was not found",
        },
      });
      return;
    }
    if (err.code === "P2003") {
      res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Referenced record does not exist",
        },
      });
      return;
    }
    if (err.code === "P2034") {
      res.status(409).json({
        success: false,
        error: {
          code: "CONFLICT",
          message: "Concurrent transaction conflict, please retry",
        },
      });
      return;
    }
  }

  const errObj = err as { code?: string; message?: string; cause?: { code?: string; originalCode?: string } };
  const isSerializationConflict =
    errObj?.code === "40001" ||
    errObj?.cause?.code === "40001" ||
    errObj?.cause?.originalCode === "40001" ||
    (typeof errObj?.message === "string" &&
      (errObj.message.includes("could not serialize access") ||
        errObj.message.includes("40001") ||
        errObj.message.includes("deadlock detected")));

  if (isSerializationConflict) {
    res.status(409).json({
      success: false,
      error: {
        code: "CONFLICT",
        message: "Concurrent transaction conflict, please retry",
      },
    });
    return;
  }

  logger.error({ err }, "Unhandled server error");
  Sentry.captureException(err);

  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred",
    },
  });
}
