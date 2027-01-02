#!/usr/bin/env node

import "dotenv/config";
import { spawn, execFileSync } from "node:child_process";
import net from "node:net";
import readline from "node:readline";

const POSTGRES_USER = process.env.POSTGRES_USER || "looksbay";
const POSTGRES_PASSWORD = process.env.POSTGRES_PASSWORD || "looksbay";
const POSTGRES_DB = process.env.POSTGRES_DB || "looksbay";
const POSTGRES_PORT = Number(process.env.POSTGRES_PORT || 5433);
const API_PORT = Number(process.env.API_PORT || 4000);
const WEB_PORT = Number(process.env.WEB_PORT || process.env.PORT || 3000);

function syncLocalPort(urlValue, port, fallbackPath = "") {
  const fallback = `http://localhost:${port}${fallbackPath}`;
  if (!urlValue) return fallback;
  try {
    const parsed = new URL(urlValue);
    if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
      parsed.port = String(port);
      return parsed.toString().replace(/\/$/, "");
    }
    return urlValue;
  } catch {
    return fallback;
  }
}

const WEB_URL = syncLocalPort(process.env.WEB_URL, WEB_PORT);
const BETTER_AUTH_URL = syncLocalPort(process.env.BETTER_AUTH_URL, WEB_PORT);
const NEXT_PUBLIC_APP_URL = syncLocalPort(process.env.NEXT_PUBLIC_APP_URL, WEB_PORT);
const API_INTERNAL_URL = syncLocalPort(process.env.API_INTERNAL_URL, API_PORT);
const S3_PUBLIC_URL = process.env.S3_PUBLIC_URL
  ? syncLocalPort(process.env.S3_PUBLIC_URL, API_PORT)
  : `http://localhost:${API_PORT}/api/v1/storage/public`;

function syncPgPort(dbUrl) {
  const fallback = `postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@localhost:${POSTGRES_PORT}/${POSTGRES_DB}`;
  if (!dbUrl) return fallback;
  try {
    const parsed = new URL(dbUrl);
    if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
      parsed.port = String(POSTGRES_PORT);
      return parsed.toString();
    }
    return dbUrl;
  } catch {
    return fallback;
  }
}

const childEnv = {
  ...process.env,
  FORCE_COLOR: "1",
  POSTGRES_PORT: String(POSTGRES_PORT),
  DATABASE_URL: syncPgPort(process.env.DATABASE_URL),
  API_PORT: String(API_PORT),
  WEB_PORT: String(WEB_PORT),
  PORT: String(WEB_PORT),
  WEB_URL,
  BETTER_AUTH_URL,
  API_INTERNAL_URL,
  NEXT_PUBLIC_APP_URL,
  S3_PUBLIC_URL,
};

const C = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
};

function nowTime() {
  return new Date().toTimeString().slice(0, 8);
}

function tag(label, color) {
  return `${C.gray}${nowTime()}${C.reset} ${color}${C.bold}[${label.padEnd(5)}]${C.reset}`;
}

function logSection(label, color, message) {
  console.log(`${tag(label, color)} ${message}`);
}

function checkPortFree(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    socket.setTimeout(600);
    socket.on("connect", () => {
      socket.destroy();
      resolve(false);
    });
    socket.on("timeout", () => {
      socket.destroy();
      resolve(true);
    });
    socket.on("error", () => {
      resolve(true);
    });
  });
}

function runSyncCommand(cmd, args, label, color) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      stdio: ["ignore", "pipe", "pipe"],
      env: childEnv,
    });

    const pipeStream = (stream, isErr) => {
      const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });
      rl.on("line", (line) => {
        const cleaned = line.trimEnd();
        if (!cleaned) return;
        if (isErr) {
          console.error(`${tag(label, color)} ${cleaned}`);
        } else {
          console.log(`${tag(label, color)} ${cleaned}`);
        }
      });
    };

    if (child.stdout) pipeStream(child.stdout, false);
    if (child.stderr) pipeStream(child.stderr, true);

    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(" ")} exited with code ${code ?? 1}`));
    });
  });
}

function findRunningPostgresContainer() {
  try {
    const out = execFileSync(
      "docker",
      ["ps", "--format", "{{.Names}}\t{{.Ports}}"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
    );
    const lines = out.split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      const [name, ports = ""] = line.split("\t");
      if (ports.includes(`:${POSTGRES_PORT}->5432`)) {
        return name;
      }
    }
  } catch {
    // Docker CLI unavailable or daemon not running
  }
  return null;
}

async function ensurePostgresReady() {
  const alreadyListening = !(await checkPortFree(POSTGRES_PORT, "127.0.0.1"));
  const existingContainer = findRunningPostgresContainer();

  if (alreadyListening) {
    if (existingContainer) {
      try {
        execFileSync(
          "docker",
          ["exec", existingContainer, "pg_isready", "-U", POSTGRES_USER, "-d", POSTGRES_DB],
          { stdio: "ignore" }
        );
        logSection(
          "db",
          C.magenta,
          `${C.green}Reusing running container "${existingContainer}" on localhost:${POSTGRES_PORT}/${POSTGRES_DB}${C.reset}`
        );
        return existingContainer;
      } catch {
        // Fall through to port check
      }
    }
    logSection(
      "db",
      C.magenta,
      `${C.green}Reusing existing PostgreSQL on localhost:${POSTGRES_PORT}/${POSTGRES_DB}${C.reset}`
    );
    return existingContainer;
  }

  logSection("db", C.magenta, `Starting PostgreSQL (port ${POSTGRES_PORT}) via Docker Compose...`);
  try {
    await runSyncCommand("docker", ["compose", "up", "-d"], "db", C.magenta);
  } catch (err) {
    const dbReachable = !(await checkPortFree(POSTGRES_PORT, "127.0.0.1"));
    if (!dbReachable) {
      throw err;
    }
    logSection(
      "db",
      C.yellow,
      `Docker Compose step skipped; port ${POSTGRES_PORT} already active.`
    );
  }

  const containerName = findRunningPostgresContainer() || "looksbay-postgres";
  for (let i = 0; i < 30; i += 1) {
    try {
      execFileSync(
        "docker",
        ["exec", containerName, "pg_isready", "-U", POSTGRES_USER, "-d", POSTGRES_DB],
        { stdio: "ignore" }
      );
      logSection(
        "db",
        C.magenta,
        `${C.green}PostgreSQL healthy on localhost:${POSTGRES_PORT}/${POSTGRES_DB} (${containerName})${C.reset}`
      );
      return containerName;
    } catch {
      const tcpBusy = !(await checkPortFree(POSTGRES_PORT, "127.0.0.1"));
      if (tcpBusy && i >= 3) {
        logSection(
          "db",
          C.magenta,
          `${C.green}PostgreSQL port ${POSTGRES_PORT} accepting connections${C.reset}`
        );
        return containerName;
      }
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  throw new Error(`Timed out waiting for PostgreSQL on port ${POSTGRES_PORT}`);
}

function formatPinoLevel(levelNum) {
  if (levelNum >= 60) return `${C.red}${C.bold}FATAL${C.reset}`;
  if (levelNum >= 50) return `${C.red}${C.bold}ERROR${C.reset}`;
  if (levelNum >= 40) return `${C.yellow}${C.bold}WARN ${C.reset}`;
  if (levelNum >= 30) return `${C.green}INFO ${C.reset}`;
  if (levelNum >= 20) return `${C.cyan}DEBUG${C.reset}`;
  return `${C.gray}TRACE${C.reset}`;
}

function formatStatusCode(code) {
  if (code >= 500) return `${C.red}${code}${C.reset}`;
  if (code >= 400) return `${C.yellow}${code}${C.reset}`;
  if (code >= 300) return `${C.cyan}${code}${C.reset}`;
  return `${C.green}${code}${C.reset}`;
}

function formatApiLine(rawLine, suppressHealthLogs) {
  const line = rawLine.trimEnd();
  if (!line) return null;

  if (line.startsWith("{") && line.endsWith("}")) {
    try {
      const obj = JSON.parse(line);
      const lvl = formatPinoLevel(Number(obj.level ?? 30));

      if (obj.req && obj.res) {
        const url = String(obj.req.url ?? "/");
        if (suppressHealthLogs && (url === "/health" || url === "/ready")) {
          return null;
        }
        const method = String(obj.req.method ?? "REQ").padEnd(6);
        const status = formatStatusCode(Number(obj.res.statusCode ?? 200));
        const ms =
          typeof obj.responseTime === "number" ? ` ${C.dim}(${obj.responseTime}ms)${C.reset}` : "";
        return `${lvl} ${C.bold}${method}${C.reset} ${url} -> ${status}${ms}`;
      }

      const msg = typeof obj.msg === "string" ? obj.msg : line;
      const errMsg = obj.err?.message ? ` | ${C.red}${obj.err.message}${C.reset}` : "";
      return `${lvl} ${msg}${errMsg}`;
    } catch {
      return line;
    }
  }

  return line;
}

async function waitForUrl(url, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return true;
    } catch {
      // keep waiting
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

async function main() {
  console.log("");
  console.log(`${C.bold}${C.cyan}======================================================================${C.reset}`);
  console.log(`${C.bold}${C.cyan}  LOOKSBAY STUDIO & MARKETPLACE — FULL-STACK DEV ENVIRONMENT${C.reset}`);
  console.log(`${C.bold}${C.cyan}======================================================================${C.reset}`);

  const [apiFree, webFree] = await Promise.all([
    checkPortFree(API_PORT),
    checkPortFree(WEB_PORT),
  ]);

  if (!apiFree || !webFree) {
    if (!apiFree) {
      logSection("setup", C.red, `Port ${API_PORT} (Backend API) is already in use.`);
    }
    if (!webFree) {
      logSection("setup", C.red, `Port ${WEB_PORT} (Frontend Web) is already in use.`);
    }
    logSection(
      "setup",
      C.yellow,
      `Stop the existing process (check: lsof -i :${WEB_PORT} -i :${API_PORT}) and run pnpm dev:all again.`
    );
    process.exit(1);
  }

  const pgContainer = await ensurePostgresReady();

  logSection("setup", C.cyan, "Building workspace packages (@looksbay/shared, db, auth, ui)...");
  await runSyncCommand("pnpm", ["turbo", "run", "build", "--filter=./packages/*"], "setup", C.cyan);

  logSection("db", C.magenta, "Verifying Prisma migrations...");
  await runSyncCommand("pnpm", ["--filter", "@looksbay/db", "prisma", "migrate", "deploy"], "db", C.magenta);

  if (pgContainer) {
    try {
      const categoryCount = execFileSync(
        "docker",
        [
          "exec",
          pgContainer,
          "psql",
          "-U",
          POSTGRES_USER,
          "-d",
          POSTGRES_DB,
          "-Atc",
          'SELECT COUNT(*) FROM "Category";',
        ],
        { encoding: "utf8" }
      ).trim();
      if (categoryCount === "0") {
        logSection("db", C.magenta, "Empty database detected — seeding initial marketplace catalog & users...");
        await runSyncCommand("pnpm", ["--filter", "@looksbay/db", "seed"], "db", C.magenta);
      } else {
        logSection("db", C.magenta, `Database already seeded (${categoryCount} categories ready).`);
      }
    } catch {
      // Non-Docker local Postgres fallback: skip psql count check
    }
  }

  console.log("");
  logSection(
    "setup",
    C.cyan,
    `Launching Backend API (:${API_PORT}) and Next.js Frontend (:${WEB_PORT})...`
  );

  let shuttingDown = false;
  let suppressHealthLogs = true;
  const children = [];

  const spawnService = (label, color, command, args, filterLine) => {
    const child = spawn(command, args, {
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
      env: childEnv,
    });

    children.push({ label, child });

    const attachReader = (stream, isErr) => {
      const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });
      rl.on("line", (line) => {
        const formatted = filterLine ? filterLine(line) : line.trimEnd();
        if (!formatted) return;
        const out = `${tag(label, color)} ${formatted}`;
        if (isErr) console.error(out);
        else console.log(out);
      });
    };

    if (child.stdout) attachReader(child.stdout, false);
    if (child.stderr) attachReader(child.stderr, true);

    child.on("exit", (code, signal) => {
      if (shuttingDown) return;
      logSection(
        label,
        C.red,
        `Process exited unexpectedly (code=${code ?? "null"}, signal=${signal ?? "none"}). Stopping all services...`
      );
      void shutdownAll(1);
    });

    return child;
  };

  async function shutdownAll(exitCode = 0) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log("");
    logSection("setup", C.yellow, "Shutting down Backend API & Next.js Frontend cleanly...");

    for (const { child } of children) {
      if (child.pid && child.exitCode === null) {
        try {
          process.kill(-child.pid, "SIGTERM");
        } catch {
          // Process already gone
        }
      }
    }

    await new Promise((r) => setTimeout(r, 1500));

    for (const { child } of children) {
      if (child.pid && child.exitCode === null) {
        try {
          process.kill(-child.pid, "SIGKILL");
        } catch {
          // Already exited
        }
      }
    }

    logSection("setup", C.green, "All dev servers stopped.");
    process.exit(exitCode);
  }

  process.on("SIGINT", () => void shutdownAll(0));
  process.on("SIGTERM", () => void shutdownAll(0));

  spawnService("api", C.green, "pnpm", ["--filter", "@looksbay/server", "dev"], (line) =>
    formatApiLine(line, suppressHealthLogs)
  );
  spawnService("web", C.blue, "pnpm", ["--filter", "@looksbay/frontend", "dev"], (line) => {
    const trimmed = line.trimEnd();
    return trimmed ? trimmed : null;
  });

  const apiCheckUrl = `${API_INTERNAL_URL}/health`;
  const [apiReady, webReady] = await Promise.all([
    waitForUrl(apiCheckUrl),
    waitForUrl(WEB_URL),
  ]);
  suppressHealthLogs = false;

  if (!shuttingDown && apiReady && webReady) {
    console.log("");
    console.log(`${C.bold}${C.green}======================================================================${C.reset}`);
    console.log(`${C.bold}${C.green}  ALL SERVICES READY — ORGANIZED FULL-STACK MODE${C.reset}`);
    console.log(`${C.green}----------------------------------------------------------------------${C.reset}`);
    console.log(`  ${C.bold}Frontend (Next.js 16) :${C.reset} ${WEB_URL}`);
    console.log(`  ${C.bold}Marketplace Catalog   :${C.reset} ${WEB_URL}/templates`);
    console.log(`  ${C.bold}Backend API (Express) :${C.reset} ${API_INTERNAL_URL}  (health: /health)`);
    console.log(`  ${C.bold}PostgreSQL 17         :${C.reset} localhost:${POSTGRES_PORT}/${POSTGRES_DB}`);
    console.log(`${C.green}----------------------------------------------------------------------${C.reset}`);
    console.log(`  ${C.bold}Demo Accounts:${C.reset}`);
    console.log(`    Admin  : admin@looksbay.com   / AdminPassword123!`);
    console.log(`    Seller : studio@looksbay.com  / SellerPassword123!`);
    console.log(`    Buyer  : buyer@looksbay.com   / BuyerPassword123!`);
    console.log(`${C.green}----------------------------------------------------------------------${C.reset}`);
    console.log(`  Logs below are grouped by ${C.green}${C.bold}[api  ]${C.reset} and ${C.blue}${C.bold}[web  ]${C.reset}. Press ${C.bold}Ctrl+C${C.reset} to stop everything.`);
    console.log(`${C.bold}${C.green}======================================================================${C.reset}`);
    console.log("");
  } else if (!shuttingDown) {
    logSection("setup", C.yellow, "Servers started, though readiness check timed out. Inspect logs above.");
  }
}

main().catch((err) => {
  console.error(`${tag("setup", C.red)} ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
