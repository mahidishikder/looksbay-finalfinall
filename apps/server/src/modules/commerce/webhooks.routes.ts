import crypto from "node:crypto";
import express, { Router } from "express";
import { z } from "zod";
import { prisma } from "@looksbay/db";
import { env } from "../../env.js";
import { AppError } from "../../lib/errors.js";
import { sendSuccess } from "../../lib/response.js";
import { requireAuth } from "../../middleware/auth.js";
import { mockPaymentProvider } from "../../providers/payment.provider.js";
import { processPaymentWebhook } from "./checkout.service.js";

export const webhookRouter: Router = Router();

webhookRouter.post(
  "/:provider",
  express.raw({ type: "*/*", limit: "2mb" }),
  async (req, res) => {
    const provider = req.params.provider;
    if (!provider) {
      throw AppError.validation("Missing payment provider");
    }

    const rawBody = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(typeof req.body === "string" ? req.body : JSON.stringify(req.body ?? {}));

    const result = await processPaymentWebhook(provider, rawBody, req.headers);
    sendSuccess(res, result);
  }
);

export const mockCheckoutRouter: Router = Router();

const mockCompleteSchema = z.object({
  orderId: z.string().min(1),
  outcome: z.enum(["succeeded", "failed", "expired"]),
});

// Dev-only endpoint called by /mock-checkout/[orderId] page to simulate a signed provider webhook
mockCheckoutRouter.post("/complete", requireAuth, async (req, res) => {
  if (env.NODE_ENV === "production" || env.PAYMENT_PROVIDER !== "mock") {
    throw AppError.notFound("Mock checkout is disabled");
  }

  const body = mockCompleteSchema.parse(req.body);
  const order = await prisma.order.findFirst({
    where: { id: body.orderId, buyerId: req.user!.id },
  });
  if (!order) {
    throw AppError.notFound("Order not found");
  }

  const eventType =
    body.outcome === "succeeded"
      ? "payment.succeeded"
      : body.outcome === "expired"
        ? "payment.expired"
        : "payment.failed";

  const { body: rawText, signature } = mockPaymentProvider.signEventPayload({
    eventId: `evt_mock_${order.id}_${body.outcome}_${crypto.randomUUID().slice(0, 8)}`,
    type: eventType,
    orderId: order.id,
    providerRef: order.providerRef ?? `mock_sess_${order.id}`,
    amountCents: order.totalCents,
    currency: order.currency,
  });

  const result = await processPaymentWebhook("mock", Buffer.from(rawText, "utf8"), {
    "x-mock-signature": signature,
  });

  sendSuccess(res, {
    ...result,
    outcome: body.outcome,
    redirectUrl:
      body.outcome === "succeeded"
        ? `/checkout/success?orderId=${encodeURIComponent(order.id)}`
        : `/checkout/cancel?orderId=${encodeURIComponent(order.id)}`,
  });
});
