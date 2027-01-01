import crypto from "node:crypto";
import { env } from "../env.js";

function deriveKey(secret: string): Buffer {
  return crypto.createHash("sha256").update(secret).digest();
}

interface EncryptedEnvelope {
  v: 1;
  iv: string;
  tag: string;
  ciphertext: string;
}

export function encryptJson<T>(value: T): EncryptedEnvelope {
  const key = deriveKey(env.PAYOUT_ENCRYPTION_KEY);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(value), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    v: 1,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    ciphertext: ciphertext.toString("base64"),
  };
}

export function decryptJson<T>(payload: unknown): T | null {
  if (!payload || typeof payload !== "object") return null;
  const candidate = payload as Partial<EncryptedEnvelope>;
  if (
    candidate.v !== 1 ||
    typeof candidate.iv !== "string" ||
    typeof candidate.tag !== "string" ||
    typeof candidate.ciphertext !== "string"
  ) {
    return null;
  }

  const key = deriveKey(env.PAYOUT_ENCRYPTION_KEY);
  const iv = Buffer.from(candidate.iv, "base64");
  const tag = Buffer.from(candidate.tag, "base64");
  const ciphertext = Buffer.from(candidate.ciphertext, "base64");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
  return JSON.parse(plaintext) as T;
}

export function signHmac(data: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(data).digest("hex");
}

export function verifyHmac(data: string, signature: string, secret: string): boolean {
  const expected = signHmac(data, secret);
  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
