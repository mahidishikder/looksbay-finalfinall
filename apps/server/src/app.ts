import cors from "cors";
import express, { Router, type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { toNodeHandler } from "better-auth/node";
import { auth, registerAuthEmailHandlers } from "@looksbay/auth";
import { prisma } from "@looksbay/db";
import { env } from "./env.js";
import { logger } from "./logger.js";
import { sendPasswordResetEmail, sendVerificationEmail } from "./providers/email.provider.js";
import { csrfOriginCheck } from "./middleware/csrf.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { authLimiter, generalApiLimiter } from "./middleware/rate-limit.js";
import { adminRouter } from "./modules/admin/admin.routes.js";
import { authOnboardingRouter } from "./modules/auth/auth.routes.js";
import { buyerRouter } from "./modules/buyer/buyer.routes.js";
import { catalogRouter } from "./modules/catalog/catalog.routes.js";
import { mockCheckoutRouter, webhookRouter } from "./modules/commerce/webhooks.routes.js";
import { sellerRouter } from "./modules/seller/seller.routes.js";
import { storageRouter } from "./modules/storage/storage.routes.js";

export function createApp(): Express {
  registerAuthEmailHandlers({
    sendVerificationEmail: ({ user, url }) =>
      sendVerificationEmail({ to: user.email, name: user.name, url }),
    sendResetPassword: ({ user, url }) =>
      sendPasswordResetEmail({ to: user.email, name: user.name, url }),
  });

  const app = express();

  app.set("trust proxy", 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  const allowedOrigins = [env.WEB_URL, env.BETTER_AUTH_URL];
  if (env.NODE_ENV !== "production") {
    const webPort = String(env.WEB_PORT);
    allowedOrigins.push(`http://localhost:${webPort}`, `http://127.0.0.1:${webPort}`);
  }

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("CORS policy: Origin not allowed"));
      },
      credentials: true,
    })
  );

  if (env.NODE_ENV !== "test") {
    app.use(pinoHttp({ logger }));
  }

  // Health & readiness probes
  app.get("/health", (_req, res) => {
    res.json({ success: true, data: { status: "ok" } });
  });

  app.get("/ready", async (_req, res, next) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ success: true, data: { status: "ready", db: "ok" } });
    } catch (err) {
      next(err);
    }
  });

  app.use(csrfOriginCheck);

  // Mount Better Auth BEFORE express.json() as required by Express 5 / Better Auth docs
  app.use("/api/auth", authLimiter);
  app.all("/api/auth/*splat", toNodeHandler(auth));

  // Webhooks require raw body before express.json()
  app.use("/api/v1/webhooks", webhookRouter);

  // Local dev signed storage upload & download
  app.use("/api/v1/storage", storageRouter);

  app.use(express.json({ limit: "1mb" }));

  const apiRouter: Router = Router();
  apiRouter.use(generalApiLimiter);
  apiRouter.use("/auth", authOnboardingRouter);
  apiRouter.use(catalogRouter);
  apiRouter.use("/mock-checkout", mockCheckoutRouter);
  apiRouter.use("/seller", sellerRouter);
  apiRouter.use("/admin", adminRouter);
  apiRouter.use(buyerRouter);

  app.use("/api/v1", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
