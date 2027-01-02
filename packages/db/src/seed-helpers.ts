import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "./client.js";
import type { Role } from "./generated/prisma/enums.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buf) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function hashBetterAuthPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const key = crypto.scryptSync(password.normalize("NFKC"), salt, 64, {
    N: 16384,
    r: 16,
    p: 1,
    maxmem: 128 * 16384 * 16 * 2,
  });
  return `${salt}:${key.toString("hex")}`;
}

/**
 * Create a minimal valid ZIP buffer for seeded DOWNLOAD templates.
 */
export function createMinimalZipBuffer(fileName: string, contentText: string): Buffer {
  const nameBuf = Buffer.from(fileName, "utf8");
  const dataBuf = Buffer.from(contentText, "utf8");
  const crc = crc32(dataBuf);

  const localHeader = Buffer.alloc(30 + nameBuf.length);
  localHeader.writeUInt32LE(0x04034b50, 0);
  localHeader.writeUInt16LE(20, 4);
  localHeader.writeUInt32LE(crc >>> 0, 14);
  localHeader.writeUInt32LE(dataBuf.length, 18);
  localHeader.writeUInt32LE(dataBuf.length, 22);
  localHeader.writeUInt16LE(nameBuf.length, 26);
  nameBuf.copy(localHeader, 30);

  const centralHeader = Buffer.alloc(46 + nameBuf.length);
  centralHeader.writeUInt32LE(0x02014b50, 0);
  centralHeader.writeUInt16LE(20, 4);
  centralHeader.writeUInt16LE(20, 6);
  centralHeader.writeUInt32LE(crc >>> 0, 16);
  centralHeader.writeUInt32LE(dataBuf.length, 20);
  centralHeader.writeUInt32LE(dataBuf.length, 24);
  centralHeader.writeUInt16LE(nameBuf.length, 28);
  nameBuf.copy(centralHeader, 46);

  const centralDirOffset = localHeader.length + dataBuf.length;
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(centralHeader.length, 12);
  eocd.writeUInt32LE(centralDirOffset, 16);

  return Buffer.concat([localHeader, dataBuf, centralHeader, eocd]);
}

export interface SeedUserSpec {
  id: string;
  name: string;
  email: string;
  role: Role;
  password: string;
}

export async function upsertSeedUsers(users: SeedUserSpec[]): Promise<void> {
  for (const u of users) {
    const existingByEmail = await prisma.user.findUnique({
      where: { email: u.email },
      select: { id: true },
    });

    const userId = existingByEmail?.id ?? u.id;

    await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, emailVerified: true },
      create: {
        id: userId,
        name: u.name,
        email: u.email,
        emailVerified: true,
        role: u.role,
      },
    });

    const existingAccount = await prisma.account.findFirst({
      where: { userId, providerId: "credential" },
    });

    if (!existingAccount) {
      await prisma.account.create({
        data: {
          id: `acc_${userId}`,
          userId,
          accountId: userId,
          providerId: "credential",
          password: hashBetterAuthPassword(u.password),
        },
      });
    }
  }
}

export async function ensurePlatformSettingsAndCategories(): Promise<Map<string, string>> {
  await prisma.setting.upsert({
    where: { key: "platform" },
    update: {},
    create: {
      key: "platform",
      value: {
        commissionBps: 2000,
        holdDays: 14,
        minPayoutCents: 5000,
      },
    },
  });

  const categorySeeds = [
    { name: "Designer & Portfolio", slug: "designer", sortOrder: 1 },
    { name: "Startup & SaaS", slug: "startup", sortOrder: 2 },
    { name: "Sales Pages", slug: "sales-pages", sortOrder: 3 },
    { name: "Wellness & Coaching", slug: "wellness", sortOrder: 4 },
    { name: "Real Estate", slug: "real-estate", sortOrder: 5 },
    { name: "Law & Consultancy", slug: "consultancy", sortOrder: 6 },
    { name: "Social & Creators", slug: "social-media", sortOrder: 7 },
    { name: "Next.js & Code", slug: "nextjs-code", sortOrder: 8 },
    { name: "WordPress Themes", slug: "wordpress", sortOrder: 9 },
    { name: "Non-profit", slug: "non-profit", sortOrder: 10 },
  ];

  const categoriesBySlug = new Map<string, string>();
  for (const cat of categorySeeds) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, sortOrder: cat.sortOrder },
      create: cat,
    });
    categoriesBySlug.set(cat.slug, record.id);
  }
  return categoriesBySlug;
}

export function writeSeedBundleZip(
  sellerId: string,
  fileName: string,
  readmeText: string
): { fileKey: string; fileSize: number } {
  const dir = path.resolve(
    __dirname,
    "../../../apps/server/storage/private/templates/bundles",
    sellerId
  );
  fs.mkdirSync(dir, { recursive: true });
  const buf = createMinimalZipBuffer("README.txt", readmeText);
  fs.writeFileSync(path.join(dir, fileName), buf);
  return {
    fileKey: `templates/bundles/${sellerId}/${fileName}`,
    fileSize: buf.length,
  };
}
