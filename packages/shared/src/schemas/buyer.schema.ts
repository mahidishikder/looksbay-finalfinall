import { z } from "zod";
import { ORDER_STATUSES, TICKET_STATUSES } from "../enums.js";
import { httpsUrlSchema, paginationQuerySchema } from "./common.schema.js";

export const updateMeSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  image: httpsUrlSchema.nullable().optional(),
});

export const checkoutQuoteSchema = z.object({
  templateId: z.string().trim().min(1),
  couponCode: z
    .string()
    .trim()
    .max(40)
    .transform((v) => v.toUpperCase())
    .optional(),
});

export const createCheckoutSchema = checkoutQuoteSchema.extend({
  acceptTerms: z.literal(true, {
    message: "You must accept the marketplace license and terms",
  }),
});

export const buyerOrdersQuerySchema = paginationQuerySchema.extend({
  status: z.enum(ORDER_STATUSES).optional(),
});

export const updateFulfillmentSchema = z.object({
  buyerEmail: z.string().trim().email("Valid platform account email required"),
});

export const refundRequestSchema = z.object({
  reason: z.string().trim().min(10, "Please describe the reason for refund (min 10 chars)").max(2000),
});

export const upsertReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10, "Review must be at least 10 characters").max(2000),
});

export const templateIdParamSchema = z.object({
  templateId: z.string().trim().min(1).max(128),
});

export const createTicketSchema = z.object({
  subject: z.string().trim().min(3).max(150),
  body: z.string().trim().min(5).max(4000),
  templateId: z.string().trim().min(1).optional(),
});

export const createTicketMessageSchema = z.object({
  body: z.string().trim().min(1).max(4000),
});

export const updateTicketSchema = z.object({
  status: z.enum(TICKET_STATUSES),
});

export const ticketsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(TICKET_STATUSES).optional(),
});
