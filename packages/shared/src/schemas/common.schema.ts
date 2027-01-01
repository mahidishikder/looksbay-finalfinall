import { z } from "zod";

export const httpsUrlSchema = z
  .string()
  .trim()
  .url("Must be a valid URL")
  .refine((val) => val.toLowerCase().startsWith("https://"), "URL must use https://");

export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug may only contain lowercase letters, numbers, and hyphens");

export const handleSchema = z
  .string()
  .trim()
  .min(3)
  .max(40)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Handle may only contain lowercase letters, numbers, and hyphens");

export const idParamSchema = z.object({
  id: z.string().trim().min(1).max(128),
});

export const slugParamSchema = z.object({
  slug: z.string().trim().min(1).max(120),
});

export const handleParamSchema = z.object({
  handle: z.string().trim().min(1).max(60),
});

export const mediaIdParamSchema = z.object({
  id: z.string().trim().min(1).max(128),
  mediaId: z.string().trim().min(1).max(128),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().trim().max(64).optional(),
  q: z.string().trim().max(120).optional(),
  status: z.string().trim().max(40).optional(),
});

export const UPLOAD_LIMITS = {
  IMAGE_MAX_BYTES: 5 * 1024 * 1024, // 5 MB
  ZIP_MAX_BYTES: 200 * 1024 * 1024, // 200 MB
  ALLOWED_IMAGE_MIMES: ["image/jpeg", "image/png", "image/webp"] as const,
  ALLOWED_ZIP_MIMES: [
    "application/zip",
    "application/x-zip-compressed",
    "application/octet-stream",
  ] as const,
} as const;

export function parseSortParam<T extends string>(
  rawSort: string | undefined,
  allowedFields: readonly T[],
  fallbackField: T,
  fallbackDirection: "asc" | "desc" = "desc"
): { field: T; direction: "asc" | "desc" } {
  if (!rawSort) {
    return { field: fallbackField, direction: fallbackDirection };
  }

  const [rawField, rawDir] = rawSort.split(":");
  const field = allowedFields.find((item) => item === rawField) ?? fallbackField;
  const direction = rawDir === "asc" || rawDir === "desc" ? rawDir : fallbackDirection;
  return { field, direction };
}
