import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const pgUser = process.env.POSTGRES_USER ?? "looksbay";
const pgPassword = process.env.POSTGRES_PASSWORD ?? "looksbay";
const pgDb = process.env.POSTGRES_DB ?? "looksbay";
const pgPort = process.env.POSTGRES_PORT ?? "5433";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url:
      process.env.DATABASE_URL ??
      `postgresql://${pgUser}:${pgPassword}@localhost:${pgPort}/${pgDb}`,
  },
});
