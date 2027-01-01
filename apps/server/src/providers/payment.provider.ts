import { env } from "../env.js";
import { signHmac, verifyHmac } from "../lib/crypto.js";
import { AppError } from "../lib/errors.js";

export interface CheckoutInput {
  orderId: string;
  orderNumber: string;
  amountCents: number;
  currency: string;
  templateTitle: string;
  buyerEmail: string;
  successUrl: string;
  cancelUrl: string;
}

export interface PaymentEvent {
  eventId: string;
  provider: string;
  type: "payment.succeeded" | "payment.failed" | "payment.expired";
  orderId: string;
  providerRef: string;
  amountCents: number;
  currency: string;
}

export interface PaymentProvider {
  readonly name: string;
  createCheckout(input: CheckoutInput): Promise<{ url: string; providerRef: string }>;
  verifyWebhook(
    rawBody: Buffer,
    headers: Record<string, string | string[] | undefined>
  ): Promise<PaymentEvent>;
  refund(providerRef: string, amountCents: number): Promise<void>;
}

class MockPaymentProvider implements PaymentProvider {
  public readonly name = "mock";

  async createCheckout(input: CheckoutInput): Promise<{ url: string; providerRef: string }> {
    const providerRef = `mock_sess_${input.orderId}`;
    const url = `${env.WEB_URL}/mock-checkout/${encodeURIComponent(input.orderId)}`;
    return { url, providerRef };
  }

  async verifyWebhook(
    rawBody: Buffer,
    headers: Record<string, string | string[] | undefined>
  ): Promise<PaymentEvent> {
    const sigHeader = headers["x-mock-signature"];
    const signature = Array.isArray(sigHeader) ? sigHeader[0] : sigHeader;

    const payloadText = rawBody.toString("utf8");
    if (!signature || !verifyHmac(payloadText, signature, env.PAYMENT_WEBHOOK_SECRET)) {
      throw AppError.forbidden("Invalid mock webhook signature");
    }

    const parsed = JSON.parse(payloadText) as Partial<PaymentEvent>;
    if (
      !parsed.eventId ||
      !parsed.type ||
      !parsed.orderId ||
      !parsed.providerRef ||
      typeof parsed.amountCents !== "number" ||
      !parsed.currency
    ) {
      throw AppError.validation("Malformed payment webhook payload");
    }

    return {
      eventId: parsed.eventId,
      provider: "mock",
      type: parsed.type,
      orderId: parsed.orderId,
      providerRef: parsed.providerRef,
      amountCents: parsed.amountCents,
      currency: parsed.currency,
    };
  }

  async refund(_providerRef: string, _amountCents: number): Promise<void> {
    // Mock refund succeeds immediately in dev/test
  }

  signEventPayload(payload: Omit<PaymentEvent, "provider">): {
    body: string;
    signature: string;
  } {
    const body = JSON.stringify({ ...payload, provider: "mock" });
    const signature = signHmac(body, env.PAYMENT_WEBHOOK_SECRET);
    return { body, signature };
  }
}

export const mockPaymentProvider = new MockPaymentProvider();

export function getPaymentProvider(providerName = env.PAYMENT_PROVIDER): PaymentProvider {
  if (providerName === "mock") {
    if (env.NODE_ENV === "production") {
      throw new Error("Mock payment provider cannot be used in production");
    }
    return mockPaymentProvider;
  }

  throw AppError.invalidState(
    `Payment provider "${providerName}" requires production credentials and adapter configuration`
  );
}
