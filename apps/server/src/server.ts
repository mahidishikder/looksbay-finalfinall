import * as Sentry from "@sentry/node";
import { env } from "./env.js";
import { logger } from "./logger.js";
import { createApp } from "./app.js";
import { startScheduledJobs } from "./jobs/scheduled-jobs.js";

if (env.SENTRY_DSN) {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    tracesSampleRate: env.NODE_ENV === "production" ? 0.1 : 1.0,
  });
}

const app = createApp();
const stopJobs = startScheduledJobs();

const server = app.listen(env.API_PORT, () => {
  logger.info(`Looksbay Express API listening on http://localhost:${env.API_PORT}`);
});

function shutdown(signal: string): void {
  logger.info({ signal }, "Shutting down Express API");
  stopJobs();
  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
