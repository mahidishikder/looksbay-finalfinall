export const ROLES = ["USER", "SELLER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const SELLER_STATUSES = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"] as const;
export type SellerStatus = (typeof SELLER_STATUSES)[number];

export const TEMPLATE_STATUSES = [
  "DRAFT",
  "PENDING_REVIEW",
  "PUBLISHED",
  "REJECTED",
  "UNPUBLISHED",
  "SUSPENDED",
] as const;
export type TemplateStatus = (typeof TEMPLATE_STATUSES)[number];

export const DELIVERY_TYPES = ["DOWNLOAD", "TRANSFER"] as const;
export type DeliveryType = (typeof DELIVERY_TYPES)[number];

export const PLATFORMS = [
  "SQUARESPACE",
  "WORDPRESS",
  "SHOPIFY",
  "WIX",
  "WEBFLOW",
  "NEXTJS",
  "HTML",
  "OTHER",
] as const;
export type Platform = (typeof PLATFORMS)[number];

export const ORDER_STATUSES = ["PENDING", "PAID", "FAILED", "EXPIRED", "REFUNDED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const FULFILLMENT_STATUSES = [
  "AWAITING_BUYER",
  "AWAITING_SELLER",
  "DELIVERED",
] as const;
export type FulfillmentStatus = (typeof FULFILLMENT_STATUSES)[number];

export const LEDGER_TYPES = [
  "SALE_CREDIT",
  "REFUND_DEBIT",
  "PAYOUT_DEBIT",
  "PAYOUT_REVERSAL",
  "ADJUSTMENT",
] as const;
export type LedgerType = (typeof LEDGER_TYPES)[number];

export const PAYOUT_STATUSES = ["REQUESTED", "APPROVED", "PAID", "REJECTED"] as const;
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];

export const REFUND_STATUSES = ["REQUESTED", "APPROVED", "REJECTED"] as const;
export type RefundStatus = (typeof REFUND_STATUSES)[number];

export const DISCOUNT_TYPES = ["PERCENT", "FIXED"] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export const TICKET_STATUSES = ["OPEN", "ANSWERED", "CLOSED"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const ERROR_CODES = [
  "VALIDATION_ERROR",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "ALREADY_OWNED",
  "INVALID_STATE",
  "INSUFFICIENT_BALANCE",
  "COUPON_INVALID",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const DEFAULT_PLATFORM_SETTINGS = {
  commissionBps: 2000,
  holdDays: 14,
  minPayoutCents: 5000,
} as const;
