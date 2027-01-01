import { z } from "zod";
import { PLATFORMS } from "../enums.js";
import { paginationQuerySchema } from "./common.schema.js";

export const templateListQuerySchema = paginationQuerySchema.extend({
  category: z.string().trim().max(100).optional(),
  platform: z.enum(PLATFORMS).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  featured: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export type TemplateListQuery = z.infer<typeof templateListQuerySchema>;

export const sellerReviewsQuerySchema = paginationQuerySchema;
