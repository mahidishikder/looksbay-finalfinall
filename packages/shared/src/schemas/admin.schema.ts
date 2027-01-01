import { z } from "zod";
import {
  ORDER_STATUSES,
  PAYOUT_STATUSES,
  REFUND_STATUSES,
  ROLES,
  SELLER_STATUSES,
  TEMPLATE_STATUSES,
} from "../enums.js";
import { paginationQuerySchema, slugSchema } from "./common.schema.js";

export const adminUsersQuerySchema = paginationQuerySchema.extend({
  role: z.enum(ROLES).optional(),
  banned: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export const banUserSchema = z.object({
  reason: z.string().trim().min(3).max(500),
  expiresAt: z.string().datetime().optional(),
});

export const adminSellersQuerySchema = paginationQuerySchema.extend({
  status: z.enum(SELLER_STATUSES).optional(),
});

export const adminTemplatesQuerySchema = paginationQuerySchema.extend({
  status: z.enum(TEMPLATE_STATUSES).optional(),
});

export const rejectReasonSchema = z.object({
  reason: z.string().trim().min(5, "Reason is required (min 5 characters)").max(1000),
});

export const optionalNoteSchema = z.object({
  note: z.string().trim().max(1000).optional(),
});

export const featureTemplateSchema = z.object({
  isFeatured: z.boolean(),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: slugSchema,
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

export const updateCategorySchema = createCategorySchema.partial();

export const adminOrdersQuerySchema = paginationQuerySchema.extend({
  status: z.enum(ORDER_STATUSES).optional(),
});

export const adminRefundsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(REFUND_STATUSES).optional(),
});

export const adminPayoutsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(PAYOUT_STATUSES).optional(),
});

export const markPayoutPaidSchema = z.object({
  reference: z.string().trim().min(3, "Payment reference is required").max(150),
  note: z.string().trim().max(500).optional(),
});

export const adminReviewsQuerySchema = paginationQuerySchema.extend({
  hidden: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export const updateReviewVisibilitySchema = z.object({
  hidden: z.boolean(),
});

export const updatePlatformSettingsSchema = z.object({
  commissionBps: z.number().int().min(0).max(9000).optional(),
  holdDays: z.number().int().min(0).max(90).optional(),
  minPayoutCents: z.number().int().min(100).max(1_000_000).optional(),
});

export const adminAuditLogsQuerySchema = paginationQuerySchema.extend({
  entity: z.string().trim().max(60).optional(),
  action: z.string().trim().max(80).optional(),
});
