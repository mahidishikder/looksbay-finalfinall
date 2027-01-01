import type { DiscountType } from "./enums.js";

/**
 * Format integer USD cents as a display currency string (e.g. 18000 -> "$180.00").
 */
export function formatCents(cents: number): string {
  const isNegative = cents < 0;
  const abs = Math.abs(Math.trunc(cents));
  const dollars = Math.floor(abs / 100);
  const remainder = abs % 100;
  const formatted = `$${dollars.toLocaleString("en-US")}.${remainder.toString().padStart(2, "0")}`;
  return isNegative ? `-${formatted}` : formatted;
}

/**
 * Compute discount in integer cents clamped to [0, priceCents].
 */
export function calculateDiscountCents(
  priceCents: number,
  discountType: DiscountType,
  value: number
): number {
  if (priceCents <= 0 || value <= 0) return 0;

  if (discountType === "PERCENT") {
    const pct = Math.min(100, Math.max(0, Math.trunc(value)));
    return Math.min(priceCents, Math.round((priceCents * pct) / 100));
  }

  return Math.min(priceCents, Math.trunc(value));
}

/**
 * Compute integer commission and seller net from totalCents and basis points.
 * Guarantees commissionCents + sellerNetCents === totalCents.
 */
export function splitCommissionCents(
  totalCents: number,
  commissionRateBps: number
): { commissionCents: number; sellerNetCents: number } {
  const safeTotal = Math.max(0, Math.trunc(totalCents));
  const safeBps = Math.min(10000, Math.max(0, Math.trunc(commissionRateBps)));
  const commissionCents = Math.round((safeTotal * safeBps) / 10000);
  const sellerNetCents = safeTotal - commissionCents;
  return { commissionCents, sellerNetCents };
}

/**
 * Compute checkout pricing totals entirely in integer cents.
 */
export function calculateOrderTotals(params: {
  priceCents: number;
  commissionRateBps: number;
  coupon?: { type: DiscountType; value: number } | null;
}): {
  priceCents: number;
  discountCents: number;
  totalCents: number;
  commissionCents: number;
  sellerNetCents: number;
} {
  const priceCents = Math.max(0, Math.trunc(params.priceCents));
  const discountCents = params.coupon
    ? calculateDiscountCents(priceCents, params.coupon.type, params.coupon.value)
    : 0;
  const totalCents = Math.max(0, priceCents - discountCents);
  const { commissionCents, sellerNetCents } = splitCommissionCents(
    totalCents,
    params.commissionRateBps
  );

  return {
    priceCents,
    discountCents,
    totalCents,
    commissionCents,
    sellerNetCents,
  };
}
