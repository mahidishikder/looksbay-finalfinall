import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import yauzl from "yauzl";
import { UPLOAD_LIMITS } from "@looksbay/shared";
import { env } from "../env.js";
import { signHmac, verifyHmac } from "../lib/crypto.js";
import { AppError } from "../lib/errors.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_STORAGE_ROOT = path.resolve(__dirname, "../../storage");

const FORBIDDEN_ZIP_EXTENSIONS = new Set([
  ".exe",
  ".bat",
  ".cmd",
  ".com",
  ".msi",
  ".scr",
  ".pif",
  ".vbs",
  ".vbe",
  ".wsf",
  ".wsh",
  ".ps1",
  ".sh",
  ".bash",
  ".zsh",
  ".dll",
  ".so",
  ".dylib",
  ".app",
  ".dmg",
  ".pkg",
  ".deb",
  ".rpm",
  ".jar",
  ".elf",
  ".bin",
]);

function isS3Configured(): boolean {
  return Boolean(
    env.S3_ENDPOINT &&
      env.S3_ACCESS_KEY_ID &&
      env.S3_SECRET_ACCESS_KEY &&
      env.S3_PRIVATE_BUCKET &&
      env.S3_PUBLIC_BUCKET
  );
}

let s3Client: S3Client | null = null;
function getS3Client(): S3Client {
  if (!s3Client) {
    s3Client = new S3Client({
      region: env.S3_REGION || "auto",
      endpoint: env.S3_ENDPOINT,
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY_ID,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY,
      },
    });
  }
  return s3Client;
}

export function generateObjectKey(kind: "image" | "zip", sellerId: string, fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  const safeExt = kind === "image" ? ([".jpg", ".jpeg", ".png", ".webp"].includes(ext) ? ext : ".png") : ".zip";
  const folder = kind === "image" ? "templates/images" : "templates/bundles";
  return `${folder}/${sellerId}/${Date.now()}-${crypto.randomUUID()}${safeExt}`;
}

export function getPublicAssetUrl(key: string): string {
  if (key.startsWith("http://") || key.startsWith("https://")) {
    return key;
  }
  if (isS3Configured() && env.S3_PUBLIC_URL) {
    return `${env.S3_PUBLIC_URL.replace(/\/$/, "")}/${key}`;
  }
  return `${env.API_INTERNAL_URL}/api/v1/storage/public/${encodeURIComponent(key)}`;
}

export async function createPresignedUploadUrl(params: {
  kind: "image" | "zip";
  sellerId: string;
  fileName: string;
  mime: string;
  size: number;
}): Promise<{ url: string; key: string; publicUrl?: string }> {
  const key = generateObjectKey(params.kind, params.sellerId, params.fileName);

  if (isS3Configured()) {
    const bucket = params.kind === "image" ? env.S3_PUBLIC_BUCKET : env.S3_PRIVATE_BUCKET;
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: params.mime,
      ContentLength: params.size,
    });
    const url = await getSignedUrl(getS3Client(), command, { expiresIn: 600 });
    return {
      url,
      key,
      publicUrl: params.kind === "image" ? getPublicAssetUrl(key) : undefined,
    };
  }

  // Local signed upload URL (proxied through Next.js /api/v1/storage/upload)
  const exp = Date.now() + 10 * 60 * 1000;
  const sig = signHmac(`${key}:${params.kind}:${params.size}:${exp}`, env.BETTER_AUTH_SECRET);
  const url = `/api/v1/storage/upload?key=${encodeURIComponent(key)}&kind=${params.kind}&size=${params.size}&exp=${exp}&sig=${sig}`;

  return {
    url,
    key,
    publicUrl: params.kind === "image" ? `/api/v1/storage/public/${encodeURIComponent(key)}` : undefined,
  };
}

export async function createSignedDownloadUrl(key: string): Promise<string> {
  if (isS3Configured()) {
    const command = new GetObjectCommand({
      Bucket: env.S3_PRIVATE_BUCKET,
      Key: key,
    });
    return getSignedUrl(getS3Client(), command, { expiresIn: 300 });
  }

  const exp = Date.now() + 5 * 60 * 1000; // 5 minute expiry
  const sig = signHmac(`download:${key}:${exp}`, env.BETTER_AUTH_SECRET);
  return `/api/v1/storage/download?key=${encodeURIComponent(key)}&exp=${exp}&sig=${sig}`;
}

export function verifySignedStorageToken(
  payload: string,
  expStr: string,
  sig: string
): boolean {
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) {
    return false;
  }
  return verifyHmac(payload, sig, env.BETTER_AUTH_SECRET);
}

export async function saveLocalStorageObject(
  kind: "image" | "zip",
  key: string,
  buffer: Buffer
): Promise<void> {
  const bucketDir = kind === "image" ? "public" : "private";
  const target = resolveSafeLocalPath(bucketDir, key);
  await fsp.mkdir(path.dirname(target), { recursive: true });
  await fsp.writeFile(target, buffer);
}

export function resolveSafeLocalPath(bucket: "public" | "private", key: string): string {
  const baseDir = path.join(LOCAL_STORAGE_ROOT, bucket);
  const resolved = path.resolve(baseDir, key);
  if (!resolved.startsWith(baseDir + path.sep)) {
    throw AppError.forbidden("Invalid storage key path");
  }
  return resolved;
}

export async function verifyUploadedObject(params: {
  kind: "image" | "zip";
  key: string;
}): Promise<{ size: number }> {
  if (isS3Configured()) {
    const bucket = params.kind === "image" ? env.S3_PUBLIC_BUCKET : env.S3_PRIVATE_BUCKET;
    const head = await getS3Client().send(
      new HeadObjectCommand({ Bucket: bucket, Key: params.key })
    );
    const size = head.ContentLength ?? 0;
    const maxBytes =
      params.kind === "image" ? UPLOAD_LIMITS.IMAGE_MAX_BYTES : UPLOAD_LIMITS.ZIP_MAX_BYTES;
    if (size <= 0 || size > maxBytes) {
      throw AppError.validation("Uploaded object size violates limits");
    }

    if (params.kind === "zip") {
      const obj = await getS3Client().send(
        new GetObjectCommand({ Bucket: bucket, Key: params.key })
      );
      const bytes = await obj.Body?.transformToByteArray();
      if (!bytes) {
        throw AppError.validation("Uploaded ZIP file is empty");
      }
      await scanZipBuffer(Buffer.from(bytes));
    }
    return { size };
  }

  const bucketDir = params.kind === "image" ? "public" : "private";
  const filePath = resolveSafeLocalPath(bucketDir, params.key);
  if (!fs.existsSync(filePath)) {
    throw AppError.validation("Uploaded file was not found in storage");
  }
  const stat = await fsp.stat(filePath);
  const maxBytes =
    params.kind === "image" ? UPLOAD_LIMITS.IMAGE_MAX_BYTES : UPLOAD_LIMITS.ZIP_MAX_BYTES;
  if (stat.size <= 0 || stat.size > maxBytes) {
    throw AppError.validation("Uploaded object size violates limits");
  }

  const buffer = await fsp.readFile(filePath);
  if (params.kind === "image") {
    validateImageMagicBytes(buffer);
  } else {
    await scanZipBuffer(buffer);
  }

  return { size: stat.size };
}

export async function deleteStorageObject(
  kind: "image" | "zip",
  key: string
): Promise<void> {
  if (isS3Configured()) {
    const bucket = kind === "image" ? env.S3_PUBLIC_BUCKET : env.S3_PRIVATE_BUCKET;
    await getS3Client().send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    return;
  }

  const bucketDir = kind === "image" ? "public" : "private";
  const filePath = resolveSafeLocalPath(bucketDir, key);
  if (fs.existsSync(filePath)) {
    await fsp.unlink(filePath);
  }
}

export function validateImageMagicBytes(buffer: Buffer): void {
  const isJpeg =
    buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";

  if (!isJpeg && !isPng && !isWebp) {
    throw AppError.validation("Uploaded image file does not match allowed JPEG, PNG, or WebP format");
  }
}

/**
 * Inspect ZIP central directory in memory without ever extracting files to disk.
 * Rejects path traversal entries and executable/script payloads.
 */
export async function scanZipBuffer(buffer: Buffer): Promise<void> {
  if (buffer.length < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
    throw AppError.validation("Invalid ZIP archive signature");
  }

  await new Promise<void>((resolve, reject) => {
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (err, zipfile) => {
      if (err || !zipfile) {
        reject(AppError.validation("Corrupted or unreadable ZIP archive"));
        return;
      }

      let failed = false;
      zipfile.readEntry();

      zipfile.on("entry", (entry) => {
        if (failed) return;
        const name = entry.fileName;

        if (
          name.startsWith("/") ||
          name.startsWith("\\") ||
          name.includes("..") ||
          name.includes("\0")
        ) {
          failed = true;
          zipfile.close();
          reject(AppError.validation(`ZIP contains unsafe path entry: ${name}`));
          return;
        }

        if (!name.endsWith("/")) {
          const ext = path.extname(name).toLowerCase();
          if (FORBIDDEN_ZIP_EXTENSIONS.has(ext)) {
            failed = true;
            zipfile.close();
            reject(AppError.validation(`ZIP contains prohibited executable file: ${name}`));
            return;
          }
        }

        zipfile.readEntry();
      });

      zipfile.on("end", () => {
        if (!failed) resolve();
      });

      zipfile.on("error", (zipErr: Error) => {
        if (!failed) {
          failed = true;
          reject(
            AppError.validation(
              `Unsafe or malformed ZIP archive: ${zipErr?.message || "scan failed"}`
            )
          );
        }
      });
    });
  });
}
