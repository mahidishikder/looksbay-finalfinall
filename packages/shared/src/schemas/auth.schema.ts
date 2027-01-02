import { z } from "zod";
import { sellerApplicationSchema } from "./seller.schema.js";

export const registerUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be at most 80 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters"),
});

export const registerSellerAccountSchema = registerUserSchema.extend(
  sellerApplicationSchema.shape
);

export const registerAdminSchema = registerUserSchema.extend({
  inviteCode: z
    .string()
    .trim()
    .min(8, "Admin invite key must be at least 8 characters")
    .max(128, "Admin invite key is too long"),
});

export type RegisterUserInput = z.infer<typeof registerUserSchema>;
export type RegisterSellerAccountInput = z.infer<typeof registerSellerAccountSchema>;
export type RegisterAdminInput = z.infer<typeof registerAdminSchema>;
