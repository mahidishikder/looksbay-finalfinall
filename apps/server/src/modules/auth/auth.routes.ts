import { Router } from "express";
import { registerAdminSchema } from "@looksbay/shared";
import { authLimiter } from "../../middleware/rate-limit.js";
import { validate } from "../../middleware/validate.js";
import { registerAdminHandler } from "./auth.controller.js";

export const authOnboardingRouter: Router = Router();

authOnboardingRouter.post(
  "/register-admin",
  authLimiter,
  validate({ body: registerAdminSchema }),
  registerAdminHandler
);
