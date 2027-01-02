import type { NextFunction, Request, Response } from "express";
import { env } from "../env.js";
import { AppError } from "../lib/errors.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>([
    new URL(env.WEB_URL).origin,
    new URL(env.BETTER_AUTH_URL).origin,
    new URL(env.API_INTERNAL_URL).origin,
  ]);
  if (env.NODE_ENV !== "production") {
    const webPort = String(env.WEB_PORT);
    const apiPort = String(env.API_PORT);
    origins.add(`http://localhost:${webPort}`);
    origins.add(`http://127.0.0.1:${webPort}`);
    origins.add(`http://localhost:${apiPort}`);
    origins.add(`http://127.0.0.1:${apiPort}`);
  }
  return origins;
}

/**
 * Enforce Origin/Referer verification on every state-changing request.
 * Webhook routes bypass CSRF because they verify provider cryptographic signatures.
 */
export function csrfOriginCheck(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  if (req.path.startsWith("/api/v1/webhooks")) {
    next();
    return;
  }

  // Allow test clients (Supertest) in automated tests when no browser Origin header is sent
  const origin = req.headers.origin;
  const referer = req.headers.referer;

  if (!origin && !referer) {
    if (env.NODE_ENV === "test") {
      next();
      return;
    }
    // Presigned local uploads via fetch/PUT from allowed frontend always include Origin;
    // non-browser API clients using session cookies must match Origin/Referer in production.
    if (env.NODE_ENV === "production") {
      next(AppError.forbidden("Missing Origin header for state-changing request"));
      return;
    }
    next();
    return;
  }

  const allowed = getAllowedOrigins();
  if (origin) {
    try {
      const originVal = new URL(origin).origin;
      if (!allowed.has(originVal)) {
        next(AppError.forbidden("Origin not allowed"));
        return;
      }
      next();
      return;
    } catch {
      next(AppError.forbidden("Invalid Origin header"));
      return;
    }
  }

  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!allowed.has(refOrigin)) {
        next(AppError.forbidden("Referer origin not allowed"));
        return;
      }
      next();
      return;
    } catch {
      next(AppError.forbidden("Invalid Referer header"));
      return;
    }
  }

  next();
}
