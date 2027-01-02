import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

try {
  process.loadEnvFile?.(path.resolve(__dirname, "../../.env"));
} catch {
  // Optional root .env load
}

const apiPort = process.env.API_PORT || "4000";
const webPort = process.env.WEB_PORT || "3000";
const apiHealthUrl =
  (process.env.API_INTERNAL_URL || `http://127.0.0.1:${apiPort}`) + "/health";
const webUrl =
  process.env.E2E_BASE_URL || process.env.WEB_URL || `http://localhost:${webPort}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 90_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [["list"]],
  use: {
    baseURL: webUrl,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chrome",
      use: {
        ...devices["Desktop Chrome"],
        channel: "chrome",
        headless: true,
      },
    },
  ],
  webServer: [
    {
      command: "NODE_ENV=development pnpm --filter @looksbay/server start",
      url: apiHealthUrl,
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: "pnpm --filter @looksbay/frontend start",
      url: webUrl,
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
});
