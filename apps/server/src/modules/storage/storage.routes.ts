import fs from "node:fs";
import path from "node:path";
import express, { Router } from "express";
import { UPLOAD_LIMITS } from "@looksbay/shared";
import { AppError } from "../../lib/errors.js";
import { sendSuccess } from "../../lib/response.js";
import {
  resolveSafeLocalPath,
  saveLocalStorageObject,
  scanZipBuffer,
  validateImageMagicBytes,
  verifySignedStorageToken,
} from "../../providers/storage.provider.js";

export const storageRouter: Router = Router();

storageRouter.put(
  "/upload",
  express.raw({ type: "*/*", limit: "205mb" }),
  async (req, res) => {
    const key = typeof req.query.key === "string" ? req.query.key : "";
    const kind = req.query.kind === "zip" ? "zip" : req.query.kind === "image" ? "image" : null;
    const sizeStr = typeof req.query.size === "string" ? req.query.size : "";
    const expStr = typeof req.query.exp === "string" ? req.query.exp : "";
    const sig = typeof req.query.sig === "string" ? req.query.sig : "";

    if (!key || !kind || !sizeStr || !expStr || !sig) {
      throw AppError.validation("Missing signed upload parameters");
    }

    const valid = verifySignedStorageToken(`${key}:${kind}:${sizeStr}:${expStr}`, expStr, sig);
    if (!valid) {
      throw AppError.forbidden("Invalid or expired upload signature");
    }

    const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body ?? "");
    const maxSize =
      kind === "image" ? UPLOAD_LIMITS.IMAGE_MAX_BYTES : UPLOAD_LIMITS.ZIP_MAX_BYTES;

    if (buffer.length === 0 || buffer.length > maxSize) {
      throw AppError.validation("File size exceeds permitted limit");
    }

    if (kind === "image") {
      validateImageMagicBytes(buffer);
    } else {
      await scanZipBuffer(buffer);
    }

    await saveLocalStorageObject(kind, key, buffer);
    sendSuccess(res, { key, size: buffer.length }, 201);
  }
);

storageRouter.get("/public/*key", (req, res) => {
  const rawParam = (req.params as { key?: string | string[] }).key;
  const key = Array.isArray(rawParam) ? rawParam.join("/") : rawParam || "";
  if (!key) throw AppError.notFound("Asset not found");

  const filePath = resolveSafeLocalPath("public", decodeURIComponent(key));
  if (!fs.existsSync(filePath)) {
    throw AppError.notFound("Asset not found");
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType =
    ext === ".png"
      ? "image/png"
      : ext === ".webp"
        ? "image/webp"
        : "image/jpeg";
  res.setHeader("Content-Type", contentType);
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  fs.createReadStream(filePath).pipe(res);
});

storageRouter.get("/download", (req, res) => {
  const key = typeof req.query.key === "string" ? req.query.key : "";
  const expStr = typeof req.query.exp === "string" ? req.query.exp : "";
  const sig = typeof req.query.sig === "string" ? req.query.sig : "";

  if (!key || !expStr || !sig) {
    throw AppError.validation("Missing download parameters");
  }

  if (!verifySignedStorageToken(`download:${key}:${expStr}`, expStr, sig)) {
    throw AppError.forbidden("Invalid or expired download link");
  }

  const filePath = resolveSafeLocalPath("private", key);
  if (!fs.existsSync(filePath)) {
    throw AppError.notFound("Bundle file not found");
  }

  const filename = path.basename(filePath);
  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  fs.createReadStream(filePath).pipe(res);
});
