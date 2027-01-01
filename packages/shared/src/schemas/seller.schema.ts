import { z } from "zod";
import {
  DELIVERY_TYPES,
  DISCOUNT_TYPES,
  FULFILLMENT_STATUSES,
  PLATFORMS,
  TEMPLATE_STATUSES,
} from "../enums.js";
import {
  handleSchema,
  httpsUrlSchema,
  paginationQuerySchema,
  slugSchema,
  UPLOAD_LIMITS,
} from "./common.schema.js";

export const payoutMethodSchema = z.object({
  type: z.enum(["bank", "payoneer", "wise", "bkash_nagad"]),
  accountLabel: z.string().trim().min(2).max(100),
  accountDetails: z.string().trim().min(4).max(500),
});

export const sellerApplicationSchema = z.object({
  handle: handleSchema,
  displayName: z.string().trim().min(2).max(80),
  bio: z.string().trim().min(20).max(1000),
  website: httpsUrlSchema.optional().or(z.literal("")),
  portfolioUrl: httpsUrlSchema,
  acceptAgreement: z.literal(true, {
    message: "You must accept the Seller Agreement",
  }),
});

export const updateSellerProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  handle: handleSchema.optional(),
  bio: z.string().trim().min(10).max(1000).optional(),
  website: httpsUrlSchema.nullable().optional().or(z.literal("")),
  portfolioUrl: httpsUrlSchema.nullable().optional().or(z.literal("")),
  payoutMethod: payoutMethodSchema.optional(),
});

export const sellerOverviewQuerySchema = z.object({
  range: z.enum(["7d", "30d", "90d", "1y"]).default("30d"),
});

export const sellerTemplatesQuerySchema = paginationQuerySchema.extend({
  status: z.enum(TEMPLATE_STATUSES).optional(),
});

export const createTemplateSchema = z.object({
  title: z.string().trim().min(3).max(120),
  slug: slugSchema.optional(),
  categoryId: z.string().trim().min(1),
  summary: z.string().trim().min(10).max(280),
  description: z.string().trim().min(30).max(8000),
  platform: z.enum(PLATFORMS),
  deliveryType: z.enum(DELIVERY_TYPES),
  priceCents: z.number().int().min(0).max(10_000_000),
  compareAtCents: z.number().int().min(0).max(10_000_000).nullable().optional(),
  demoUrl: httpsUrlSchema.nullable().optional().or(z.literal("")),
  tags: z.array(z.string().trim().min(1).max(32)).max(12).default([]),
  features: z.array(z.string().trim().min(1).max(200)).max(20).default([]),
});

export const updateTemplateSchema = createTemplateSchema.partial().extend({
  changelog: z.string().trim().max(2000).optional(),
});

export const presignUploadSchema = z
  .object({
    kind: z.enum(["image", "zip"]),
    fileName: z.string().trim().min(1).max(200),
    mime: z.string().trim().min(1).max(100),
    size: z.number().int().positive(),
  })
  .superRefine((val, ctx) => {
    const lowerMime = val.mime.toLowerCase();
    const lowerName = val.fileName.toLowerCase();

    if (val.kind === "image") {
      if (lowerMime.includes("svg") || lowerName.endsWith(".svg")) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["mime"],
          message: "SVG uploads are not allowed",
        });
      }
      if (!UPLOAD_LIMITS.ALLOWED_IMAGE_MIMES.includes(lowerMime as (typeof UPLOAD_LIMITS.ALLOWED_IMAGE_MIMES)[number])) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["mime"],
          message: "Only JPEG, PNG, and WebP images are allowed",
        });
      }
      if (val.size > UPLOAD_LIMITS.IMAGE_MAX_BYTES) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["size"],
          message: "Image size cannot exceed 5 MB",
        });
      }
    } else {
      if (!lowerName.endsWith(".zip")) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fileName"],
          message: "Template bundle must be a .zip file",
        });
      }
      if (!UPLOAD_LIMITS.ALLOWED_ZIP_MIMES.includes(lowerMime as (typeof UPLOAD_LIMITS.ALLOWED_ZIP_MIMES)[number])) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["mime"],
          message: "Invalid ZIP MIME type",
        });
      }
      if (val.size > UPLOAD_LIMITS.ZIP_MAX_BYTES) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["size"],
          message: "ZIP archive cannot exceed 200 MB",
        });
      }
    }
  });

export const addTemplateMediaSchema = z.object({
  key: z.string().trim().min(1).max(300),
  alt: z.string().trim().max(200).optional(),
  sortOrder: z.number().int().min(0).max(50).optional(),
});

export const createTemplateVersionSchema = z.object({
  version: z
    .string()
    .trim()
    .regex(/^\d+\.\d+\.\d+$/, "Version must use semantic format (e.g. 1.0.0)"),
  fileKey: z.string().trim().min(1).max(300).optional().nullable(),
  changelog: z.string().trim().max(2000).optional(),
});

export const deliverFulfillmentSchema = z.object({
  note: z.string().trim().min(3).max(1000).optional(),
});

export const sellerFulfillmentsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(FULFILLMENT_STATUSES).optional(),
});

export const replyReviewSchema = z.object({
  reply: z.string().trim().min(2).max(1500),
});

export const createCouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3)
      .max(32)
      .regex(/^[A-Za-z0-9_-]+$/, "Code may only contain letters, numbers, hyphens, and underscores")
      .transform((v) => v.toUpperCase()),
    type: z.enum(DISCOUNT_TYPES),
    value: z.number().int().positive(),
    maxUses: z.number().int().positive().max(100_000).nullable().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
    active: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    if (val.type === "PERCENT" && val.value > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["value"],
        message: "Percentage discount cannot exceed 100",
      });
    }
  });

export const updateCouponSchema = z.object({
  active: z.boolean().optional(),
  maxUses: z.number().int().positive().max(100_000).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

export const requestPayoutSchema = z.object({
  amountCents: z.number().int().positive(),
});
