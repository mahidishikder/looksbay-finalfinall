import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient } from "./generated/prisma/client.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  pgPool?: pg.Pool;
};

const pgUser = process.env.POSTGRES_USER ?? "looksbay";
const pgPassword = process.env.POSTGRES_PASSWORD ?? "looksbay";
const pgDb = process.env.POSTGRES_DB ?? "looksbay";
const pgPort = process.env.POSTGRES_PORT ?? "5433";
const connectionString =
  process.env.DATABASE_URL ??
  `postgresql://${pgUser}:${pgPassword}@localhost:${pgPort}/${pgDb}`;

const pool =
  globalForPrisma.pgPool ??
  new pg.Pool({
    connectionString,
  });

const adapter = new PrismaPg(pool);

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.pgPool = pool;
  globalForPrisma.prisma = prisma;
}
