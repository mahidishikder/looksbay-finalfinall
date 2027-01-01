import { describe, expect, it } from "vitest";
import {
  calculateDiscountCents,
  calculateOrderTotals,
  formatCents,
  splitCommissionCents,
} from "./money.js";
import {
  canTransitionFulfillment,
  canTransitionOrder,
  canTransitionPayout,
  canTransitionSeller,
  canTransitionTemplate,
} from "./state-machines.js";

describe("money helpers", () => {
  it("formats integer cents cleanly", () => {
    expect(formatCents(18000)).toBe("$180.00");
    expect(formatCents(500)).toBe("$5.00");
    expect(formatCents(-2550)).toBe("-$25.50");
  });

  it("splits commission and seller net accurately without floats", () => {
    const split = splitCommissionCents(18000, 2000);
    expect(split.commissionCents).toBe(3600);
    expect(split.sellerNetCents).toBe(14400);
    expect(split.commissionCents + split.sellerNetCents).toBe(18000);
  });

  it("calculates percent and fixed coupon discounts safely", () => {
    expect(calculateDiscountCents(18000, "PERCENT", 25)).toBe(4500);
    expect(calculateDiscountCents(18000, "PERCENT", 150)).toBe(18000);
    expect(calculateDiscountCents(18000, "FIXED", 3000)).toBe(3000);
    expect(calculateDiscountCents(18000, "FIXED", 25000)).toBe(18000);
  });

  it("computes full order totals for free and discounted checkout", () => {
    const totals = calculateOrderTotals({
      priceCents: 18000,
      commissionRateBps: 2000,
      coupon: { type: "PERCENT", value: 10 },
    });
    expect(totals).toEqual({
      priceCents: 18000,
      discountCents: 1800,
      totalCents: 16200,
      commissionCents: 3240,
      sellerNetCents: 12960,
    });
  });
});

describe("state machines", () => {
  it("enforces valid transitions", () => {
    expect(canTransitionSeller("PENDING", "APPROVED")).toBe(true);
    expect(canTransitionSeller("APPROVED", "PENDING")).toBe(false);
    expect(canTransitionTemplate("DRAFT", "PENDING_REVIEW")).toBe(true);
    expect(canTransitionTemplate("DRAFT", "PUBLISHED")).toBe(false);
    expect(canTransitionOrder("PENDING", "PAID")).toBe(true);
    expect(canTransitionOrder("PAID", "EXPIRED")).toBe(false);
    expect(canTransitionFulfillment("AWAITING_BUYER", "AWAITING_SELLER")).toBe(true);
    expect(canTransitionFulfillment("AWAITING_BUYER", "DELIVERED")).toBe(false);
    expect(canTransitionPayout("REQUESTED", "APPROVED")).toBe(true);
    expect(canTransitionPayout("PAID", "REJECTED")).toBe(false);
  });
});
