import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { z } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

const defaultWebPort = process.env.WEB_PORT || "3000";
const defaultApiPort = process.env.API_PORT || "4000";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    BETTER_AUTH_SECRET: z
      .string()
      .min(16, "BETTER_AUTH_SECRET must be at least 16 characters")
      .default("looksbay_dev_better_auth_secret_key_change_in_production_2027_x9z"),
    BETTER_AUTH_URL: z.string().url().default(`http://localhost:${defaultWebPort}`),
    GOOGLE_CLIENT_ID: z.string().optional().default(""),
    GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
    ADMIN_INVITE_CODE: z.string().optional().default(""),
    WEB_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    WEB_URL: z.string().url().default(`http://localhost:${defaultWebPort}`),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    API_INTERNAL_URL: z.string().url().default(`http://localhost:${defaultApiPort}`),
    PAYOUT_ENCRYPTION_KEY: z
      .string()
      .min(16)
      .default("looksbay_dev_payout_32_byte_key_01"),
    S3_ENDPOINT: z.string().optional().default(""),
    S3_REGION: z.string().optional().default("auto"),
    S3_ACCESS_KEY_ID: z.string().optional().default(""),
    S3_SECRET_ACCESS_KEY: z.string().optional().default(""),
    S3_PRIVATE_BUCKET: z.string().optional().default("looksbay-private"),
    S3_PUBLIC_BUCKET: z.string().optional().default("looksbay-public"),
    S3_PUBLIC_URL: z
      .string()
      .optional()
      .default(`http://localhost:${defaultApiPort}/api/v1/storage/public`),
    RESEND_API_KEY: z.string().optional().default(""),
    EMAIL_FROM: z.string().optional().default("Looksbay <noreply@looksbay.com>"),
    PAYMENT_PROVIDER: z.enum(["mock", "sslcommerz", "stripe"]).default("mock"),
    PAYMENT_SECRET_KEY: z.string().optional().default("mock_secret_key_dev"),
    PAYMENT_WEBHOOK_SECRET: z.string().optional().default("mock_webhook_secret_dev_2027"),
    SENTRY_DSN: z.string().optional().default(""),
  })
  .superRefine((val, ctx) => {
    if (val.NODE_ENV === "production" && val.PAYMENT_PROVIDER === "mock") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["PAYMENT_PROVIDER"],
        message: "Mock payment provider must be disabled in production",
      });
    }
  });

export const env = envSchema.parse(process.env);
export type AppEnv = typeof env;
