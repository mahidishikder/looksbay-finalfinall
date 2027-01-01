import * as React from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
  render,
} from "@react-email/components";
import { Resend } from "resend";
import { formatCents } from "@looksbay/shared";
import { env } from "../env.js";
import { logger } from "../logger.js";

const resendClient = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

interface EmailLayoutProps {
  preview: string;
  heading: string;
  children: React.ReactNode;
  ctaLabel?: string;
  ctaHref?: string;
}

function EmailLayout({ preview, heading, children, ctaLabel, ctaHref }: EmailLayoutProps) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: "#f5f5f7", fontFamily: "Helvetica, Arial, sans-serif", padding: "32px 16px" }}>
        <Container style={{ maxWidth: "580px", backgroundColor: "#ffffff", borderRadius: "16px", padding: "32px", border: "1px solid #e5e5ea" }}>
          <Text style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.08em", color: "#0077ed", textTransform: "uppercase", margin: "0 0 8px 0" }}>
            Looksbay Marketplace
          </Text>
          <Heading style={{ fontSize: "22px", color: "#1d1d1f", margin: "0 0 16px 0" }}>
            {heading}
          </Heading>
          <Section>{children}</Section>
          {ctaLabel && ctaHref ? (
            <Section style={{ marginTop: "24px" }}>
              <Button
                href={ctaHref}
                style={{
                  backgroundColor: "#0077ed",
                  color: "#ffffff",
                  borderRadius: "999px",
                  padding: "12px 24px",
                  fontSize: "14px",
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                {ctaLabel}
              </Button>
            </Section>
          ) : null}
          <Hr style={{ borderColor: "#e5e5ea", margin: "28px 0 16px" }} />
          <Text style={{ fontSize: "12px", color: "#6e6e73", margin: 0 }}>
            Looksbay Studio · {env.WEB_URL}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

async function deliverEmail(to: string, subject: string, element: React.ReactElement): Promise<void> {
  const html = await render(element);

  if (!resendClient) {
    logger.info({ to, subject }, "[Email Dev Preview] Resend not configured; email logged");
    return;
  }

  try {
    await resendClient.emails.send({
      from: env.EMAIL_FROM,
      to,
      subject,
      html,
    });
  } catch (err) {
    logger.error({ err, to, subject }, "Failed to send email via Resend");
  }
}

export async function sendVerificationEmail(params: {
  to: string;
  name: string;
  url: string;
}): Promise<void> {
  await deliverEmail(
    params.to,
    "Verify your Looksbay email address",
    <EmailLayout
      preview="Verify your Looksbay account email"
      heading="Confirm your email address"
      ctaLabel="Verify Email"
      ctaHref={params.url}
    >
      <Text style={{ fontSize: "15px", color: "#1d1d1f", lineHeight: "1.6" }}>
        Hi {params.name}, welcome to Looksbay. Please verify your email address before purchasing templates or applying as a seller.
      </Text>
    </EmailLayout>
  );
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  url: string;
}): Promise<void> {
  await deliverEmail(
    params.to,
    "Reset your Looksbay password",
    <EmailLayout
      preview="Reset your Looksbay password"
      heading="Reset your password"
      ctaLabel="Reset Password"
      ctaHref={params.url}
    >
      <Text style={{ fontSize: "15px", color: "#1d1d1f", lineHeight: "1.6" }}>
        Hi {params.name}, click the button below to choose a new password. If you didn&apos;t request this, you can safely ignore this email.
      </Text>
    </EmailLayout>
  );
}

export async function sendPurchaseReceiptEmail(params: {
  to: string;
  buyerName: string;
  orderNumber: string;
  templateTitle: string;
  totalCents: number;
  licenseKey: string;
  deliveryType: "DOWNLOAD" | "TRANSFER";
  orderUrl: string;
}): Promise<void> {
  await deliverEmail(
    params.to,
    `Receipt for ${params.templateTitle} (${params.orderNumber})`,
    <EmailLayout
      preview={`Order ${params.orderNumber} confirmed`}
      heading="Thank you for your purchase"
      ctaLabel="View Order & Access Template"
      ctaHref={params.orderUrl}
    >
      <Text style={{ fontSize: "15px", color: "#1d1d1f", lineHeight: "1.6" }}>
        Hi {params.buyerName}, your order <strong>{params.orderNumber}</strong> for <strong>{params.templateTitle}</strong> ({formatCents(params.totalCents)}) is confirmed.
      </Text>
      <Text style={{ fontSize: "14px", color: "#515154" }}>
        License Key: <strong>{params.licenseKey}</strong>
      </Text>
      <Text style={{ fontSize: "14px", color: "#515154" }}>
        {params.deliveryType === "DOWNLOAD"
          ? "Your template ZIP is ready for download from your Buyer Dashboard."
          : "Submit your target platform email in your Buyer Dashboard so the seller can transfer your template."}
      </Text>
    </EmailLayout>
  );
}

export async function sendSellerNewSaleEmail(params: {
  to: string;
  sellerName: string;
  templateTitle: string;
  orderNumber: string;
  sellerNetCents: number;
  dashboardUrl: string;
}): Promise<void> {
  await deliverEmail(
    params.to,
    `New sale: ${params.templateTitle} (${params.orderNumber})`,
    <EmailLayout
      preview={`You earned ${formatCents(params.sellerNetCents)}`}
      heading="You made a new sale!"
      ctaLabel="Open Seller Dashboard"
      ctaHref={params.dashboardUrl}
    >
      <Text style={{ fontSize: "15px", color: "#1d1d1f", lineHeight: "1.6" }}>
        Hi {params.sellerName}, <strong>{params.templateTitle}</strong> was just purchased (Order {params.orderNumber}). Your net earnings of <strong>{formatCents(params.sellerNetCents)}</strong> have been credited to your ledger.
      </Text>
    </EmailLayout>
  );
}

export async function sendTransferReminderEmail(params: {
  to: string;
  sellerName: string;
  templateTitle: string;
  orderNumber: string;
  buyerEmail: string;
  fulfillmentsUrl: string;
}): Promise<void> {
  await deliverEmail(
    params.to,
    `Reminder: Pending transfer for ${params.orderNumber}`,
    <EmailLayout
      preview={`Buyer ${params.buyerEmail} is waiting for template transfer`}
      heading="Pending template transfer reminder"
      ctaLabel="Complete Fulfillment"
      ctaHref={params.fulfillmentsUrl}
    >
      <Text style={{ fontSize: "15px", color: "#1d1d1f", lineHeight: "1.6" }}>
        Hi {params.sellerName}, buyer <strong>{params.buyerEmail}</strong> is awaiting transfer of <strong>{params.templateTitle}</strong> (Order {params.orderNumber}). Please complete the transfer and mark it delivered.
      </Text>
    </EmailLayout>
  );
}

export async function sendModerationNoticeEmail(params: {
  to: string;
  name: string;
  subject: string;
  heading: string;
  message: string;
  ctaLabel?: string;
  ctaHref?: string;
}): Promise<void> {
  await deliverEmail(
    params.to,
    params.subject,
    <EmailLayout
      preview={params.subject}
      heading={params.heading}
      ctaLabel={params.ctaLabel}
      ctaHref={params.ctaHref}
    >
      <Text style={{ fontSize: "15px", color: "#1d1d1f", lineHeight: "1.6" }}>
        Hi {params.name}, {params.message}
      </Text>
    </EmailLayout>
  );
}
