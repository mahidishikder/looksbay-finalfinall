import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

const runId = crypto.randomBytes(4).toString("hex");
const sellerEmail = `e2e-seller-${runId}@looksbay.test`;
const buyerEmail = `e2e-buyer-${runId}@looksbay.test`;
const password = "E2ePassword123!";
const adminEmail = "admin@looksbay.com";
const adminPassword = "AdminPassword123!";
const sellerHandle = `e2e-studio-${runId}`;
const templateTitle = `E2E Minimal Studio ${runId}`;
const couponCode = `E2E${runId.toUpperCase()}`;

function runSql(sql: string): string {
  return execFileSync(
    "docker",
    [
      "exec",
      "-i",
      "looksbay-postgres",
      "psql",
      "-U",
      "looksbay",
      "-d",
      "looksbay",
      "-Atc",
      sql,
    ],
    { encoding: "utf8" }
  ).trim();
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buf) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildMinimalPng(): Buffer {
  // Valid 1x1 transparent PNG
  return Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
    "base64"
  );
}

function buildCleanZipBuffer(): Buffer {
  const nameBuf = Buffer.from("index.html", "utf8");
  const dataBuf = Buffer.from("<h1>Looksbay E2E Template</h1>\n", "utf8");
  const crc = crc32(dataBuf);

  const local = Buffer.alloc(30 + nameBuf.length);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt32LE(crc >>> 0, 14);
  local.writeUInt32LE(dataBuf.length, 18);
  local.writeUInt32LE(dataBuf.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);
  nameBuf.copy(local, 30);

  const central = Buffer.alloc(46 + nameBuf.length);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt32LE(crc >>> 0, 16);
  central.writeUInt32LE(dataBuf.length, 20);
  central.writeUInt32LE(dataBuf.length, 24);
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

async function signOut(page: Page) {
  await page.context().clearCookies();
}

async function signInViaUi(page: Page, email: string, pass: string, expectedPath?: RegExp) {
  await signOut(page);
  await page.goto("/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(pass);
  await page.getByRole("button", { name: /Sign In/i }).first().click();
  if (expectedPath) {
    await expect(page).toHaveURL(expectedPath);
  }
}

test.describe.serial("Looksbay Full-Stack Marketplace E2E", () => {
  let createdOrderId = "";
  let createdTemplateSlug = "";

  test.afterAll(async () => {
    try {
      runSql(`
        DELETE FROM "RefundRequest" WHERE "orderId" IN (SELECT id FROM "Order" WHERE "buyerId" IN (SELECT id FROM "User" WHERE email LIKE 'e2e-%@looksbay.test'));
        DELETE FROM "Fulfillment" WHERE "orderId" IN (SELECT id FROM "Order" WHERE "buyerId" IN (SELECT id FROM "User" WHERE email LIKE 'e2e-%@looksbay.test'));
        DELETE FROM "License" WHERE "userId" IN (SELECT id FROM "User" WHERE email LIKE 'e2e-%@looksbay.test');
        DELETE FROM "Review" WHERE "userId" IN (SELECT id FROM "User" WHERE email LIKE 'e2e-%@looksbay.test');
        DELETE FROM "WishlistItem" WHERE "userId" IN (SELECT id FROM "User" WHERE email LIKE 'e2e-%@looksbay.test');
        DELETE FROM "LedgerEntry" WHERE "sellerId" IN (SELECT id FROM "SellerProfile" WHERE handle LIKE 'e2e-%');
        DELETE FROM "Order" WHERE "buyerId" IN (SELECT id FROM "User" WHERE email LIKE 'e2e-%@looksbay.test');
        DELETE FROM "Coupon" WHERE "sellerId" IN (SELECT id FROM "SellerProfile" WHERE handle LIKE 'e2e-%');
        DELETE FROM "TemplateMedia" WHERE "templateId" IN (SELECT id FROM "Template" WHERE "sellerId" IN (SELECT id FROM "SellerProfile" WHERE handle LIKE 'e2e-%'));
        DELETE FROM "TemplateVersion" WHERE "templateId" IN (SELECT id FROM "Template" WHERE "sellerId" IN (SELECT id FROM "SellerProfile" WHERE handle LIKE 'e2e-%'));
        DELETE FROM "Template" WHERE "sellerId" IN (SELECT id FROM "SellerProfile" WHERE handle LIKE 'e2e-%');
        DELETE FROM "SellerProfile" WHERE handle LIKE 'e2e-%';
        DELETE FROM "AuditLog" WHERE "entityId" LIKE 'e2e-%' OR "actorId" IN (SELECT id FROM "User" WHERE email LIKE 'e2e-%@looksbay.test');
        DELETE FROM "Session" WHERE "userId" IN (SELECT id FROM "User" WHERE email LIKE 'e2e-%@looksbay.test');
        DELETE FROM "Account" WHERE "userId" IN (SELECT id FROM "User" WHERE email LIKE 'e2e-%@looksbay.test');
        DELETE FROM "User" WHERE email LIKE 'e2e-%@looksbay.test';
      `);
    } catch {
      // Best-effort cleanup
    }
  });

  test("1. Public storefront, catalog search, and legal routes load cleanly", async ({ page }) => {
    const healthRes = await page.request.get("/health");
    expect(healthRes.ok()).toBeTruthy();

    await page.goto("/");
    await expect(page).toHaveTitle(/Looksbay/i);

    await page.goto("/templates");
    await expect(page.getByRole("heading", { name: /Premium Website Templates/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Apex SaaS Kit" })).toBeVisible();

    await page.goto("/templates/apex-nextjs-saas");
    await expect(page.getByRole("heading", { name: /Apex SaaS Kit/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Buy Now/i })).toBeVisible();

    for (const legalPath of ["/terms", "/privacy", "/refund-policy", "/license", "/seller-agreement"]) {
      const res = await page.goto(legalPath);
      expect(res?.status()).toBe(200);
    }
  });

  test("2. Register seller, verify email, submit seller application, and admin approves", async ({
    page,
  }) => {
    await page.goto("/register");
    await page.locator("#name").fill("E2E Creator");
    await page.locator("#email").fill(sellerEmail);
    await page.locator("#password").fill(password);
    await page.getByRole("button", { name: /Create Account/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    runSql(`UPDATE "User" SET "emailVerified" = true WHERE email = '${sellerEmail}';`);

    await page.goto("/seller/apply");
    await page.locator("#handle").fill(sellerHandle);
    await page.locator("#displayName").fill("E2E Studio");
    await page.locator("#portfolioUrl").fill("https://e2estudio.example.com/work");
    await page.locator("#website").fill("https://e2estudio.example.com");
    await page.locator("#bio").fill("Building high-converting Squarespace & Next.js templates for global brands.");
    await page.locator('input[type="checkbox"]').check();
    await page.getByRole("button", { name: /Submit Application/i }).click();
    await expect(page.getByText(/Application Under Review/i)).toBeVisible();

    await signInViaUi(page, adminEmail, adminPassword, /\/dashboard/);
    await page.goto(`/admin/sellers?q=${encodeURIComponent(sellerHandle)}`);
    const row = page.locator("tr", { hasText: sellerHandle });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Approve" }).click();
    await expect(row.getByText("APPROVED")).toBeVisible();
  });

  test("3. Approved seller uploads DOWNLOAD template + PNG + ZIP, submits, and admin approves", async ({
    page,
  }) => {
    await signInViaUi(page, sellerEmail, password, /\/dashboard/);
    await page.goto("/seller/templates/new");

    await page.locator("#tpl-title").fill(templateTitle);
    await page.locator("#tpl-platform").selectOption("NEXTJS");
    await page.locator("#tpl-delivery").selectOption("DOWNLOAD");
    await page.locator("#tpl-summary").fill("Conversion-ready Next.js 16 architecture template");
    await page
      .locator("#tpl-desc")
      .fill("Full-featured editorial & SaaS starter crafted with semantic tokens and accessible blocks.");
    await page.locator("#tpl-demo").fill("https://demo.example.com");
    await page.getByRole("button", { name: /Next: Pricing/i }).click();

    await page.locator("#tpl-price").fill("50");
    await page.getByRole("button", { name: /Save Draft & Continue/i }).click();
    await expect(page.getByText(/3\. Upload Preview Images/i)).toBeVisible();

    await page.locator('input[type="file"][accept*="image"]').setInputFiles({
      name: "preview.png",
      mimeType: "image/png",
      buffer: buildMinimalPng(),
    });
    await expect(page.getByText(/Uploaded images: 1/i)).toBeVisible();
    await page.getByRole("button", { name: /Next: Delivery Bundle/i }).click();

    await page.locator('input[type="file"][accept*=".zip"]').setInputFiles({
      name: "template-bundle.zip",
      mimeType: "application/zip",
      buffer: buildCleanZipBuffer(),
    });
    await expect(page.getByText(/ZIP uploaded and scanned cleanly/i)).toBeVisible();
    await page.getByRole("button", { name: /Next: Review & Submit/i }).click();

    await page.getByRole("button", { name: /Submit for Admin Review/i }).click();
    await expect(page).toHaveURL(/\/seller\/templates$/);

    await page.goto("/seller/coupons");
    await page.getByRole("button", { name: /New Coupon/i }).click();
    await page.locator("#c-code").fill(couponCode);
    await page.locator("#c-val").fill("20");
    await page.getByRole("button", { name: /Create Coupon/i }).click();
    await expect(page.getByText(couponCode)).toBeVisible();

    await signInViaUi(page, adminEmail, adminPassword, /\/dashboard/);
    await page.goto(`/admin/templates?q=${encodeURIComponent(runId)}`);
    const row = page.locator("tr", { hasText: templateTitle });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Approve" }).click();
    await expect(row.getByText("PUBLISHED")).toBeVisible();

    createdTemplateSlug = runSql(
      `SELECT slug FROM "Template" WHERE title = '${templateTitle}';`
    );
    expect(createdTemplateSlug).toBeTruthy();
  });

  test("4. Buyer checkout with seller coupon, mock payment webhook, download, invoice, review, and admin refund", async ({
    page,
  }) => {
    await page.goto("/register");
    await page.locator("#name").fill("E2E Buyer");
    await page.locator("#email").fill(buyerEmail);
    await page.locator("#password").fill(password);
    await page.getByRole("button", { name: /Create Account/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Verify access control: non-admin redirected from /admin to /dashboard
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/dashboard/);

    runSql(`UPDATE "User" SET "emailVerified" = true WHERE email = '${buyerEmail}';`);

    await page.goto(`/templates/${createdTemplateSlug}`);
    await page.getByRole("button", { name: /Buy Now/i }).click();
    await expect(page).toHaveURL(new RegExp(`/checkout/${createdTemplateSlug}`));

    await page.locator("#coupon").fill(couponCode);
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText(new RegExp(`Coupon ${couponCode} applied`, "i"))).toBeVisible();
    await expect(page.getByText("$40.00")).toBeVisible();

    await page.locator('input[type="checkbox"]').check();
    await page.getByRole("button", { name: /Continue to Payment/i }).click();
    await expect(page).toHaveURL(/\/mock-checkout\/.+/);
    createdOrderId = page.url().split("/mock-checkout/")[1] ?? "";
    expect(createdOrderId).toBeTruthy();

    await page.getByRole("button", { name: /Simulate Successful Payment/i }).click();
    await expect(page).toHaveURL(/\/checkout\/success\?orderId=/);
    await expect(page.getByText(/Order Confirmed!/i)).toBeVisible();
    await expect(page.getByText(/^LB-[A-F0-9]{4}-[A-F0-9]{4}-/)).toBeVisible();

    const invoiceRes = await page.request.get(`/api/v1/me/orders/${createdOrderId}/invoice`);
    expect(invoiceRes.ok()).toBeTruthy();
    expect(invoiceRes.headers()["content-type"]).toContain("application/pdf");

    await page.goto("/dashboard/purchases");
    await expect(page.getByText(templateTitle)).toBeVisible();

    const downloadPromise = page.waitForResponse(
      (res) => res.url().includes("/api/v1/me/licenses/") && res.url().includes("/download")
    );
    await page.getByRole("button", { name: /Download ZIP/i }).click();
    const downloadResp = await downloadPromise;
    expect(downloadResp.status()).toBe(200);

    await page.goto("/dashboard/reviews");
    const select = page.locator("#rev-tpl");
    const optionValue = await select.locator("option", { hasText: templateTitle }).getAttribute("value");
    expect(optionValue).toBeTruthy();
    await select.selectOption(optionValue!);
    await page.locator("textarea").fill("Clean architecture, crisp typography, and instant ZIP download.");
    await page.getByRole("button", { name: /Submit Review|Save Review|Post Review/i }).click();
    await expect(page.getByText(/Clean architecture, crisp typography/i)).toBeVisible();

    await page.goto(`/dashboard/orders/${createdOrderId}`);
    await expect(page.getByText(templateTitle)).toBeVisible();
    await page.getByRole("button", { name: /Request Refund/i }).click();
    await page.locator("#refund-reason").fill("Testing automated refund approval flow cleanly in E2E.");
    await page.getByRole("button", { name: /Submit Request/i }).click();
    await expect(page.getByText(/Refund Request: REQUESTED/i)).toBeVisible();

    await signInViaUi(page, adminEmail, adminPassword, /\/dashboard/);
    await page.goto("/admin/refunds");
    const refundRow = page.locator("tr", { hasText: buyerEmail });
    await expect(refundRow).toBeVisible();
    await refundRow.getByRole("button", { name: "Approve" }).click();
    await expect(refundRow.getByText("APPROVED")).toBeVisible();

    await signInViaUi(page, buyerEmail, password, /\/dashboard/);
    await page.goto("/dashboard/purchases");
    await expect(page.getByText(/License revoked/i)).toBeVisible();
  });
});
