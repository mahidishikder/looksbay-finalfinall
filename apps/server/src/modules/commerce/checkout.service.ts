import crypto from "node:crypto";
import { prisma, Prisma } from "@looksbay/db";
import { calculateOrderTotals } from "@looksbay/shared";
import { env } from "../../env.js";
import { AppError } from "../../lib/errors.js";
import { getPlatformSettings } from "../../lib/settings.js";
import { logger } from "../../logger.js";
import {
  sendPurchaseReceiptEmail,
  sendSellerNewSaleEmail,
} from "../../providers/email.provider.js";
import { getPaymentProvider } from "../../providers/payment.provider.js";

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `LB-${datePart}-${randPart}`;
}

function generateLicenseKey(): string {
  const seg = () => crypto.randomBytes(2).toString("hex").toUpperCase();
  return `LB-${seg()}-${seg()}-${seg()}-${seg()}`;
}

function addDays(base: Date, days: number): Date {
  const copy = new Date(base);
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

async function resolveCheckoutPricing(
  buyerId: string,
  templateId: string,
  couponCode?: string
) {
  const template = await prisma.template.findFirst({
    where: {
      id: templateId,
      status: "PUBLISHED",
      seller: { status: "APPROVED" },
    },
    include: {
      seller: {
        include: {
          user: { select: { id: true, email: true, name: true } },
        },
      },
    },
  });

  if (!template) {
    throw AppError.notFound("Published template not found");
  }

  if (template.seller.userId === buyerId) {
    throw AppError.invalidState("Sellers cannot purchase their own templates");
  }

  if (template.deliveryType === "DOWNLOAD") {
    const existingLicense = await prisma.license.findFirst({
      where: {
        userId: buyerId,
        templateId: template.id,
        revokedAt: null,
      },
    });
    if (existingLicense) {
      throw AppError.alreadyOwned();
    }
  }

  let coupon: {
    id: string;
    code: string;
    type: "PERCENT" | "FIXED";
    value: number;
  } | null = null;

  if (couponCode) {
    const found = await prisma.coupon.findUnique({
      where: { code: couponCode.trim().toUpperCase() },
    });
    if (
      !found ||
      !found.active ||
      found.sellerId !== template.sellerId ||
      (found.expiresAt && found.expiresAt <= new Date()) ||
      (found.maxUses !== null && found.usedCount >= found.maxUses)
    ) {
      throw AppError.couponInvalid();
    }
    coupon = {
      id: found.id,
      code: found.code,
      type: found.type,
      value: found.value,
    };
  }

  const settings = await getPlatformSettings();
  const totals = calculateOrderTotals({
    priceCents: template.priceCents,
    commissionRateBps: settings.commissionBps,
    coupon: coupon ? { type: coupon.type, value: coupon.value } : null,
  });

  return {
    template,
    coupon,
    settings,
    totals,
  };
}

export async function getCheckoutQuote(
  buyerId: string,
  input: { templateId: string; couponCode?: string }
) {
  const { template, coupon, totals } = await resolveCheckoutPricing(
    buyerId,
    input.templateId,
    input.couponCode
  );

  return {
    templateId: template.id,
    templateTitle: template.title,
    templateSlug: template.slug,
    deliveryType: template.deliveryType,
    couponCode: coupon?.code ?? null,
    ...totals,
  };
}

interface PaidOrderNotificationContext {
  buyerEmail: string;
  buyerName: string;
  sellerEmail: string;
  sellerName: string;
  orderId: string;
  orderNumber: string;
  templateTitle: string;
  totalCents: number;
  sellerNetCents: number;
  licenseKey: string;
  deliveryType: "DOWNLOAD" | "TRANSFER";
}

async function markOrderPaidInTransaction(
  tx: Prisma.TransactionClient,
  orderId: string,
  expectedAmountCents?: number
): Promise<PaidOrderNotificationContext | null> {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: {
      buyer: { select: { id: true, email: true, name: true } },
      template: {
        include: {
          seller: {
            include: {
              user: { select: { email: true, name: true } },
            },
          },
        },
      },
    },
  });

  if (!order) {
    throw AppError.notFound("Order not found");
  }

  if (order.status === "PAID") {
    return null;
  }

  if (order.status !== "PENDING") {
    throw AppError.invalidState(`Order cannot be paid from status ${order.status}`);
  }

  if (
    typeof expectedAmountCents === "number" &&
    expectedAmountCents !== order.totalCents
  ) {
    throw AppError.validation("Payment amount mismatch");
  }

  const paidAt = new Date();
  const updated = await tx.order.updateMany({
    where: { id: order.id, status: "PENDING" },
    data: { status: "PAID", paidAt },
  });

  if (updated.count === 0) {
    return null;
  }

  if (order.template.deliveryType === "DOWNLOAD") {
    const dupLicense = await tx.license.findFirst({
      where: {
        userId: order.buyerId,
        templateId: order.templateId,
        revokedAt: null,
      },
    });
    if (dupLicense) {
      throw AppError.alreadyOwned();
    }
  }

  const licenseKey = generateLicenseKey();
  await tx.license.create({
    data: {
      key: licenseKey,
      orderId: order.id,
      userId: order.buyerId,
      templateId: order.templateId,
    },
  });

  if (order.template.deliveryType === "TRANSFER") {
    await tx.fulfillment.create({
      data: {
        orderId: order.id,
        status: "AWAITING_BUYER",
      },
    });
  }

  if (order.sellerNetCents > 0) {
    const settings = await getPlatformSettings(tx);
    await tx.ledgerEntry.create({
      data: {
        sellerId: order.template.sellerId,
        type: "SALE_CREDIT",
        amountCents: order.sellerNetCents,
        availableAt: addDays(paidAt, settings.holdDays),
        orderId: order.id,
      },
    });
  }

  await tx.template.update({
    where: { id: order.templateId },
    data: { salesCount: { increment: 1 } },
  });

  if (order.couponId) {
    await tx.coupon.update({
      where: { id: order.couponId },
      data: { usedCount: { increment: 1 } },
    });
  }

  return {
    buyerEmail: order.buyer.email,
    buyerName: order.buyer.name,
    sellerEmail: order.template.seller.user.email,
    sellerName: order.template.seller.displayName,
    orderId: order.id,
    orderNumber: order.number,
    templateTitle: order.template.title,
    totalCents: order.totalCents,
    sellerNetCents: order.sellerNetCents,
    licenseKey,
    deliveryType: order.template.deliveryType,
  };
}

function dispatchPaidNotifications(ctx: PaidOrderNotificationContext): void {
  Promise.all([
    sendPurchaseReceiptEmail({
      to: ctx.buyerEmail,
      buyerName: ctx.buyerName,
      orderNumber: ctx.orderNumber,
      templateTitle: ctx.templateTitle,
      totalCents: ctx.totalCents,
      licenseKey: ctx.licenseKey,
      deliveryType: ctx.deliveryType,
      orderUrl: `${env.WEB_URL}/dashboard/orders/${ctx.orderId}`,
    }),
    sendSellerNewSaleEmail({
      to: ctx.sellerEmail,
      sellerName: ctx.sellerName,
      templateTitle: ctx.templateTitle,
      orderNumber: ctx.orderNumber,
      sellerNetCents: ctx.sellerNetCents,
      dashboardUrl: `${env.WEB_URL}/seller/sales`,
    }),
  ]).catch((err) => {
    logger.error({ err, orderId: ctx.orderId }, "Failed sending order confirmation emails");
  });
}

export async function createCheckoutSession(
  buyer: { id: string; email: string; emailVerified: boolean },
  input: { templateId: string; couponCode?: string }
) {
  if (!buyer.emailVerified) {
    throw AppError.forbidden("Please verify your email address before checkout");
  }

  const { template, coupon, settings, totals } = await resolveCheckoutPricing(
    buyer.id,
    input.templateId,
    input.couponCode
  );

  const orderNumber = generateOrderNumber();

  if (totals.totalCents === 0) {
    const { order, notifyCtx } = await prisma.$transaction(async (tx) => {
      const createdOrder = await tx.order.create({
        data: {
          number: orderNumber,
          buyerId: buyer.id,
          templateId: template.id,
          status: "PENDING",
          priceCents: totals.priceCents,
          discountCents: totals.discountCents,
          totalCents: 0,
          commissionRateBps: settings.commissionBps,
          commissionCents: 0,
          sellerNetCents: 0,
          currency: "USD",
          couponId: coupon?.id ?? null,
          provider: "free",
        },
      });

      const ctx = await markOrderPaidInTransaction(tx, createdOrder.id, 0);
      return { order: createdOrder, notifyCtx: ctx };
    });

    if (notifyCtx) {
      dispatchPaidNotifications(notifyCtx);
    }

    return {
      orderId: order.id,
      orderNumber: order.number,
      checkoutUrl: `${env.WEB_URL}/checkout/success?orderId=${encodeURIComponent(order.id)}`,
      status: "PAID" as const,
      totalCents: 0,
    };
  }

  const provider = getPaymentProvider();
  const order = await prisma.order.create({
    data: {
      number: orderNumber,
      buyerId: buyer.id,
      templateId: template.id,
      status: "PENDING",
      priceCents: totals.priceCents,
      discountCents: totals.discountCents,
      totalCents: totals.totalCents,
      commissionRateBps: settings.commissionBps,
      commissionCents: totals.commissionCents,
      sellerNetCents: totals.sellerNetCents,
      currency: "USD",
      couponId: coupon?.id ?? null,
      provider: provider.name,
    },
  });

  const session = await provider.createCheckout({
    orderId: order.id,
    orderNumber: order.number,
    amountCents: order.totalCents,
    currency: order.currency,
    templateTitle: template.title,
    buyerEmail: buyer.email,
    successUrl: `${env.WEB_URL}/checkout/success?orderId=${encodeURIComponent(order.id)}`,
    cancelUrl: `${env.WEB_URL}/checkout/cancel?orderId=${encodeURIComponent(order.id)}`,
  });

  await prisma.order.update({
    where: { id: order.id },
    data: { providerRef: session.providerRef },
  });

  return {
    orderId: order.id,
    orderNumber: order.number,
    checkoutUrl: session.url,
    status: "PENDING" as const,
    totalCents: order.totalCents,
  };
}

export async function processPaymentWebhook(
  providerName: string,
  rawBody: Buffer,
  headers: Record<string, string | string[] | undefined>
) {
  const provider = getPaymentProvider(providerName as "mock" | "sslcommerz" | "stripe");
  const event = await provider.verifyWebhook(rawBody, headers);

  let notifyCtx: PaidOrderNotificationContext | null = null;

  await prisma.$transaction(async (tx) => {
    const existingEvent = await tx.webhookEvent.findUnique({
      where: { id: event.eventId },
    });
    if (existingEvent) {
      return;
    }

    await tx.webhookEvent.create({
      data: {
        id: event.eventId,
        provider: event.provider,
        type: event.type,
      },
    });

    const order = await tx.order.findUnique({
      where: { id: event.orderId },
    });

    if (!order) {
      throw AppError.notFound("Order referenced by webhook was not found");
    }

    if (event.currency !== order.currency) {
      throw AppError.validation("Currency mismatch in webhook event");
    }

    if (event.type === "payment.succeeded") {
      notifyCtx = await markOrderPaidInTransaction(tx, order.id, event.amountCents);
      return;
    }

    if (order.status === "PENDING") {
      const nextStatus = event.type === "payment.expired" ? "EXPIRED" : "FAILED";
      await tx.order.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: { status: nextStatus },
      });
    }
  });

  if (notifyCtx) {
    dispatchPaidNotifications(notifyCtx);
  }

  return { received: true, eventId: event.eventId };
}
