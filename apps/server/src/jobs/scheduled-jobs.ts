import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "@looksbay/db";
import { env } from "../env.js";
import { logger } from "../logger.js";
import { sendTransferReminderEmail } from "../providers/email.provider.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_STORAGE_ROOT = path.resolve(__dirname, "../../storage");

export async function expirePendingOrdersJob(): Promise<number> {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const result = await prisma.order.updateMany({
    where: {
      status: "PENDING",
      createdAt: { lt: cutoff },
    },
    data: { status: "EXPIRED" },
  });
  return result.count;
}

export async function remindUndeliveredTransfersJob(): Promise<number> {
  const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000);
  const pending = await prisma.fulfillment.findMany({
    where: {
      status: "AWAITING_SELLER",
      order: {
        status: "PAID",
        paidAt: { lt: cutoff },
      },
    },
    include: {
      order: {
        include: {
          template: {
            include: {
              seller: {
                include: { user: { select: { email: true, name: true } } },
              },
            },
          },
        },
      },
    },
    take: 50,
  });

  for (const item of pending) {
    await sendTransferReminderEmail({
      to: item.order.template.seller.user.email,
      sellerName: item.order.template.seller.displayName,
      templateTitle: item.order.template.title,
      orderNumber: item.order.number,
      buyerEmail: item.buyerEmail ?? "Buyer",
      fulfillmentsUrl: `${env.WEB_URL}/seller/fulfillments`,
    });
  }

  return pending.length;
}

async function listFilesRecursive(dir: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const files: string[] = [];
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...(await listFilesRecursive(fullPath)));
      } else {
        files.push(fullPath);
      }
    }
    return files;
  } catch {
    return [];
  }
}

export async function cleanupOrphanUploadsJob(): Promise<number> {
  const cutoffMs = Date.now() - 24 * 60 * 60 * 1000;
  const [mediaRows, versionRows] = await Promise.all([
    prisma.templateMedia.findMany({ select: { key: true } }),
    prisma.templateVersion.findMany({
      where: { fileKey: { not: null } },
      select: { fileKey: true },
    }),
  ]);

  const activeKeys = new Set<string>([
    ...mediaRows.map((m) => m.key),
    ...versionRows.map((v) => v.fileKey).filter((k): k is string => Boolean(k)),
  ]);

  let removed = 0;
  for (const bucket of ["public", "private"] as const) {
    const base = path.join(LOCAL_STORAGE_ROOT, bucket);
    const files = await listFilesRecursive(base);
    for (const filePath of files) {
      const relKey = path.relative(base, filePath).split(path.sep).join("/");
      if (activeKeys.has(relKey)) continue;
      const stat = await fs.stat(filePath);
      if (stat.mtimeMs < cutoffMs) {
        await fs.unlink(filePath).catch(() => {});
        removed++;
      }
    }
  }

  return removed;
}

export function startScheduledJobs(): () => void {
  const runTick = async () => {
    try {
      const [expiredCount, reminderCount, orphanCount] = await Promise.all([
        expirePendingOrdersJob(),
        remindUndeliveredTransfersJob(),
        cleanupOrphanUploadsJob(),
      ]);
      if (expiredCount || reminderCount || orphanCount) {
        logger.info(
          { expiredCount, reminderCount, orphanCount },
          "Scheduled maintenance jobs completed"
        );
      }
    } catch (err) {
      logger.error({ err }, "Scheduled maintenance job error");
    }
  };

  const timer = setInterval(runTick, 60 * 60 * 1000);
  timer.unref();
  return () => clearInterval(timer);
}
