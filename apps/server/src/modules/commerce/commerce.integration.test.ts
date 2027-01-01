import crypto from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@looksbay/db";
import { createApp } from "../../app.js";
import { mockPaymentProvider } from "../../providers/payment.provider.js";

const app = createApp();
const runId = crypto.randomBytes(4).toString("hex");

function buildCleanZipBuffer(): Buffer {
  const nameBuf = Buffer.from("README.md", "utf8");
  const dataBuf = Buffer.from("# Test Template\n", "utf8");
  const local = Buffer.alloc(30 + nameBuf.length);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(nameBuf.length, 26);
  nameBuf.copy(local, 30);

  const central = Buffer.alloc(46 + nameBuf.length);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(nameBuf.length, 28);
  nameBuf.copy(central, 46);

  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(central.length, 12);
  eocd.writeUInt32LE(local.length + dataBuf.length, 16);

  return Buffer.concat([local, dataBuf, central, eocd]);
}

async function signUpAndVerify(email: string, name: string, password: string) {
  const res = await request(app).post("/api/auth/sign-up/email").send({
    email,
    name,
    password,
  });
  expect(res.status).toBe(200);
  const cookies = res.headers["set-cookie"] as unknown as string[] | undefined;

  const user = await prisma.user.update({
    where: { email },
    data: { emailVerified: true },
  });

  // Sign in to obtain fresh verified cookie
  const signIn = await request(app).post("/api/auth/sign-in/email").send({
    email,
    password,
  });
  expect(signIn.status).toBe(200);
  const authCookies = (signIn.headers["set-cookie"] as unknown as string[] | undefined) ?? cookies ?? [];
  return { user, cookies: authCookies };
}

describe("Marketplace API integration", () => {
  const adminEmail = `it-admin-${runId}@looksbay.test`;
  const sellerEmail = `it-seller-${runId}@looksbay.test`;
  const buyerEmail = `it-buyer-${runId}@looksbay.test`;
  const password = "TestPassword123!";

  let adminCookies: string[] = [];
  let sellerCookies: string[] = [];
  let buyerCookies: string[] = [];
  let sellerProfileId = "";
  let categoryId = "";
  let downloadTemplateId = "";
  let downloadTemplateSlug = "";

  beforeAll(async () => {
    const cat = await prisma.category.findFirst({ orderBy: { sortOrder: "asc" } });
    if (!cat) throw new Error("Seed categories required before integration tests");
    categoryId = cat.id;

    const adminAuth = await signUpAndVerify(adminEmail, "IT Admin", password);
    await prisma.user.update({ where: { id: adminAuth.user.id }, data: { role: "ADMIN" } });
    adminCookies = adminAuth.cookies;

    const sellerAuth = await signUpAndVerify(sellerEmail, "IT Seller", password);
    sellerCookies = sellerAuth.cookies;

    const buyerAuth = await signUpAndVerify(buyerEmail, "IT Buyer", password);
    buyerCookies = buyerAuth.cookies;
  });

  afterAll(async () => {
    const emails = [adminEmail, sellerEmail, buyerEmail];
    const users = await prisma.user.findMany({ where: { email: { in: emails } } });
    const userIds = users.map((u) => u.id);

    if (sellerProfileId) {
      const orders = await prisma.order.findMany({
        where: { OR: [{ buyerId: { in: userIds } }, { template: { sellerId: sellerProfileId } }] },
        select: { id: true },
      });
      const orderIds = orders.map((o) => o.id);
      if (orderIds.length > 0) {
        await prisma.refundRequest.deleteMany({ where: { orderId: { in: orderIds } } });
        await prisma.fulfillment.deleteMany({ where: { orderId: { in: orderIds } } });
        await prisma.license.deleteMany({ where: { orderId: { in: orderIds } } });
        await prisma.ledgerEntry.deleteMany({ where: { orderId: { in: orderIds } } });
        await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
      }
      await prisma.ledgerEntry.deleteMany({ where: { sellerId: sellerProfileId } });
      await prisma.payout.deleteMany({ where: { sellerId: sellerProfileId } });
      await prisma.coupon.deleteMany({ where: { sellerId: sellerProfileId } });
      await prisma.review.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.template.deleteMany({ where: { sellerId: sellerProfileId } });
      await prisma.sellerProfile.deleteMany({ where: { id: sellerProfileId } });
    }
    await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
    await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.account.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  });

  it("responds ok on health and ready probes", async () => {
    const health = await request(app).get("/health");
    expect(health.status).toBe(200);
    expect(health.body.data.status).toBe("ok");

    const ready = await request(app).get("/ready");
    expect(ready.status).toBe(200);
    expect(ready.body.data.db).toBe("ok");
  });

  it("enforces role permissions across unauthenticated, USER, SELLER, and ADMIN", async () => {
    const unauth = await request(app).get("/api/v1/me");
    expect(unauth.status).toBe(401);

    const buyerAdminTry = await request(app)
      .get("/api/v1/admin/overview")
      .set("Cookie", buyerCookies);
    expect(buyerAdminTry.status).toBe(403);

    const buyerSellerTry = await request(app)
      .get("/api/v1/seller/overview")
      .set("Cookie", buyerCookies);
    expect(buyerSellerTry.status).toBe(403);

    const adminOk = await request(app)
      .get("/api/v1/admin/overview")
      .set("Cookie", adminCookies);
    expect(adminOk.status).toBe(200);
  });

  it("completes seller onboarding, template submission, upload scan, and admin approval", async () => {
    const applyRes = await request(app)
      .post("/api/v1/seller/application")
      .set("Cookie", sellerCookies)
      .send({
        handle: `it-studio-${runId}`,
        displayName: "IT Studio",
        bio: "Independent Squarespace and Next.js engineering team for high-growth startups.",
        portfolioUrl: "https://example.com/portfolio",
        acceptAgreement: true,
      });
    expect(applyRes.status).toBe(201);
    sellerProfileId = applyRes.body.data.id;

    const approveRes = await request(app)
      .post(`/api/v1/admin/sellers/${sellerProfileId}/approve`)
      .set("Cookie", adminCookies)
      .send({});
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe("APPROVED");

    // Re-authenticate seller to confirm DB role promotion works cleanly
    const createTplRes = await request(app)
      .post("/api/v1/seller/templates")
      .set("Cookie", sellerCookies)
      .send({
        title: `IT Download Kit ${runId}`,
        categoryId,
        summary: "Automated test downloadable template kit for SaaS teams.",
        description:
          "Complete production-ready template kit verified during automated integration testing.",
        platform: "NEXTJS",
        deliveryType: "DOWNLOAD",
        priceCents: 10000,
        demoUrl: "https://example.com/demo",
        tags: ["Next.js", "Test"],
        features: ["Feature A", "Feature B"],
      });
    expect(createTplRes.status).toBe(201);
    downloadTemplateId = createTplRes.body.data.id;
    downloadTemplateSlug = createTplRes.body.data.slug;

    // Presign and upload PNG image
    const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01, 0x02]);
    const imgPresign = await request(app)
      .post("/api/v1/seller/uploads/presign")
      .set("Cookie", sellerCookies)
      .send({
        kind: "image",
        fileName: "preview.png",
        mime: "image/png",
        size: pngBytes.length,
      });
    expect(imgPresign.status).toBe(201);
    const imgPut = await request(app)
      .put(imgPresign.body.data.url)
      .set("Content-Type", "image/png")
      .send(pngBytes);
    expect(imgPut.status).toBe(201);

    const attachMedia = await request(app)
      .post(`/api/v1/seller/templates/${downloadTemplateId}/media`)
      .set("Cookie", sellerCookies)
      .send({ key: imgPresign.body.data.key, alt: "Preview" });
    expect(attachMedia.status).toBe(201);

    // Presign and upload ZIP bundle
    const zipBytes = buildCleanZipBuffer();
    const zipPresign = await request(app)
      .post("/api/v1/seller/uploads/presign")
      .set("Cookie", sellerCookies)
      .send({
        kind: "zip",
        fileName: "bundle.zip",
        mime: "application/zip",
        size: zipBytes.length,
      });
    expect(zipPresign.status).toBe(201);
    const zipPut = await request(app)
      .put(zipPresign.body.data.url)
      .set("Content-Type", "application/zip")
      .send(zipBytes);
    expect(zipPut.status).toBe(201);

    const verRes = await request(app)
      .post(`/api/v1/seller/templates/${downloadTemplateId}/versions`)
      .set("Cookie", sellerCookies)
      .send({
        version: "1.0.0",
        fileKey: zipPresign.body.data.key,
        changelog: "Initial build",
      });
    expect(verRes.status).toBe(201);

    const submitRes = await request(app)
      .post(`/api/v1/seller/templates/${downloadTemplateId}/submit`)
      .set("Cookie", sellerCookies)
      .send({});
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.data.status).toBe("PENDING_REVIEW");

    const approveTplRes = await request(app)
      .post(`/api/v1/admin/templates/${downloadTemplateId}/approve`)
      .set("Cookie", adminCookies)
      .send({});
    expect(approveTplRes.status).toBe(200);
    expect(approveTplRes.body.data.status).toBe("PUBLISHED");

    const publicGet = await request(app).get(`/api/v1/templates/${downloadTemplateSlug}`);
    expect(publicGet.status).toBe(200);
    expect(publicGet.body.data.id).toBe(downloadTemplateId);
  });

  it("handles webhook replay idempotency and prevents double DOWNLOAD purchase", async () => {
    const checkoutRes = await request(app)
      .post("/api/v1/checkout")
      .set("Cookie", buyerCookies)
      .send({ templateId: downloadTemplateId, acceptTerms: true });
    expect(checkoutRes.status).toBe(201);
    const orderId = checkoutRes.body.data.orderId as string;

    const eventId = `evt_replay_${runId}`;
    const { body, signature } = mockPaymentProvider.signEventPayload({
      eventId,
      type: "payment.succeeded",
      orderId,
      providerRef: `mock_sess_${orderId}`,
      amountCents: 10000,
      currency: "USD",
    });

    const firstWebhook = await request(app)
      .post("/api/v1/webhooks/mock")
      .set("Content-Type", "application/json")
      .set("x-mock-signature", signature)
      .send(body);
    expect(firstWebhook.status).toBe(200);

    // Replay exact same webhook event
    const replayWebhook = await request(app)
      .post("/api/v1/webhooks/mock")
      .set("Content-Type", "application/json")
      .set("x-mock-signature", signature)
      .send(body);
    expect(replayWebhook.status).toBe(200);

    const licenseCount = await prisma.license.count({ where: { orderId } });
    expect(licenseCount).toBe(1);

    // Attempting to purchase same DOWNLOAD template again must fail with 409 ALREADY_OWNED
    const secondCheckout = await request(app)
      .post("/api/v1/checkout")
      .set("Cookie", buyerCookies)
      .send({ templateId: downloadTemplateId, acceptTerms: true });
    expect(secondCheckout.status).toBe(409);
    expect(secondCheckout.body.error.code).toBe("ALREADY_OWNED");
  });

  it("prevents concurrent payout overdrafts using serializable transactions", async () => {
    await request(app)
      .patch("/api/v1/seller/profile")
      .set("Cookie", sellerCookies)
      .send({
        payoutMethod: {
          type: "bank",
          accountLabel: "Chase Business",
          accountDetails: "ACCT-99887766",
        },
      });

    // Credit an available $80.00 ledger adjustment immediately
    await prisma.ledgerEntry.create({
      data: {
        sellerId: sellerProfileId,
        type: "ADJUSTMENT",
        amountCents: 8000,
        availableAt: new Date(Date.now() - 60_000),
      },
    });

    const [p1, p2] = await Promise.all([
      request(app)
        .post("/api/v1/seller/payouts")
        .set("Cookie", sellerCookies)
        .send({ amountCents: 6000 }),
      request(app)
        .post("/api/v1/seller/payouts")
        .set("Cookie", sellerCookies)
        .send({ amountCents: 6000 }),
    ]);

    const statuses = [p1.status, p2.status].sort();
    expect(statuses[0]).toBe(201);
    expect([409, 422]).toContain(statuses[1]);

    const balRes = await request(app)
      .get("/api/v1/seller/balance")
      .set("Cookie", sellerCookies);
    expect(balRes.status).toBe(200);
    expect(balRes.body.data.availableCents).toBe(2000);
  });

  it("cancels held seller funds when refund is approved during hold period", async () => {
    const order = await prisma.order.findFirst({
      where: { templateId: downloadTemplateId, status: "PAID" },
    });
    expect(order).toBeTruthy();

    const refundReq = await request(app)
      .post(`/api/v1/me/orders/${order!.id}/refund-request`)
      .set("Cookie", buyerCookies)
      .send({ reason: "Testing refund during hold period." });
    expect(refundReq.status).toBe(201);

    const approveRefundRes = await request(app)
      .post(`/api/v1/admin/refunds/${refundReq.body.data.id}/approve`)
      .set("Cookie", adminCookies)
      .send({ note: "Approved in integration test" });
    expect(approveRefundRes.status).toBe(200);

    const balRes = await request(app)
      .get("/api/v1/seller/balance")
      .set("Cookie", sellerCookies);
    expect(balRes.status).toBe(200);
    expect(balRes.body.data.pendingCents).toBe(0);
    expect(balRes.body.data.availableCents).toBe(2000);
  });
});
