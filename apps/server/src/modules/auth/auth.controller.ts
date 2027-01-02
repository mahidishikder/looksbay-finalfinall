import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import type { RegisterAdminInput } from "@looksbay/shared";
import type { ValidatedRequest } from "../../middleware/validate.js";
import { sendSuccess } from "../../lib/response.js";
import { registerAdminWithInvite } from "./auth.service.js";

export async function registerAdminHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req as ValidatedRequest<RegisterAdminInput>).validatedBody;
    const result = await registerAdminWithInvite(body, fromNodeHeaders(req.headers));
    if (result.setCookies.length > 0) {
      res.setHeader("Set-Cookie", result.setCookies);
    }
    sendSuccess(res, { user: result.user }, 201);
  } catch (err) {
    next(err);
  }
}
