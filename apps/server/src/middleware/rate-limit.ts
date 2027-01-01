import { rateLimit } from "express-rate-limit";
import { env } from "../env.js";

const isTest = env.NODE_ENV === "test";

function createLimiter(windowMs: number, max: number, message: string) {
  return rateLimit({
    windowMs,
    max: isTest ? 10000 : max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: "RATE_LIMITED",
          message,
        },
      });
    },
  });
}

export const generalApiLimiter = createLimiter(
  15 * 60 * 1000,
  600,
  "Too many requests, please try again later"
);

export const authLimiter = createLimiter(
  15 * 60 * 1000,
  40,
  "Too many authentication attempts, please wait 15 minutes"
);

export const checkoutLimiter = createLimiter(
  15 * 60 * 1000,
  25,
  "Too many checkout attempts, please wait before retrying"
);

export const uploadLimiter = createLimiter(
  15 * 60 * 1000,
  50,
  "Too many upload requests, please try again later"
);

export const ticketLimiter = createLimiter(
  15 * 60 * 1000,
  20,
  "Too many ticket requests, please slow down"
);

export const viewCountLimiter = createLimiter(
  60 * 1000,
  60,
  "Too many view requests"
);
