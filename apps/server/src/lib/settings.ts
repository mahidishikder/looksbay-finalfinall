import { prisma, Prisma } from "@looksbay/db";
import { DEFAULT_PLATFORM_SETTINGS, type PlatformSettings } from "@looksbay/shared";

const PLATFORM_SETTINGS_KEY = "platform";

export async function getPlatformSettings(
  tx: Prisma.TransactionClient | typeof prisma = prisma
): Promise<PlatformSettings> {
  const row = await tx.setting.findUnique({
    where: { key: PLATFORM_SETTINGS_KEY },
  });

  if (!row || typeof row.value !== "object" || row.value === null) {
    return { ...DEFAULT_PLATFORM_SETTINGS };
  }

  const val = row.value as Partial<PlatformSettings>;
  return {
    commissionBps:
      typeof val.commissionBps === "number"
        ? val.commissionBps
        : DEFAULT_PLATFORM_SETTINGS.commissionBps,
    holdDays:
      typeof val.holdDays === "number"
        ? val.holdDays
        : DEFAULT_PLATFORM_SETTINGS.holdDays,
    minPayoutCents:
      typeof val.minPayoutCents === "number"
        ? val.minPayoutCents
        : DEFAULT_PLATFORM_SETTINGS.minPayoutCents,
  };
}

export async function updatePlatformSettingsRecord(
  actorId: string,
  patch: Partial<PlatformSettings>
): Promise<PlatformSettings> {
  return prisma.$transaction(async (tx) => {
    const current = await getPlatformSettings(tx);
    const next: PlatformSettings = {
      commissionBps: patch.commissionBps ?? current.commissionBps,
      holdDays: patch.holdDays ?? current.holdDays,
      minPayoutCents: patch.minPayoutCents ?? current.minPayoutCents,
    };

    await tx.setting.upsert({
      where: { key: PLATFORM_SETTINGS_KEY },
      update: { value: next as unknown as Prisma.InputJsonValue },
      create: {
        key: PLATFORM_SETTINGS_KEY,
        value: next as unknown as Prisma.InputJsonValue,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: "SETTINGS_UPDATED",
        entity: "Setting",
        entityId: PLATFORM_SETTINGS_KEY,
        meta: next as unknown as Prisma.InputJsonValue,
      },
    });

    return next;
  });
}
