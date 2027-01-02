import crypto from "node:crypto";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@looksbay/db";
import { createApp } from "../../app.js";
import { env } from "../../env.js";

const app = createApp();
const runId = crypto.randomBytes(4).toString("hex");
const adminEmail = `test-admin-${runId}@looksbay.test`;

describe("Auth Onboarding Integration", () => {
  afterAll(async () => {
    const user = await prisma.user.findUnique({
      where: { email: adminEmail },
      select: { id: true },
    });
    if (user) {
      await prisma.auditLog.deleteMany({ where: { actorId: user.id } });
      await prisma.session.deleteMany({ where: { userId: user.id } });
      await prisma.account.deleteMany({ where: { userId: user.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }
  });

  it("rejects short inviteCode via shared Zod schema", async () => {
    const res = await request(app).post("/api/v1/auth/register-admin").send({
      name: "Bad Admin",
      email: adminEmail,
      password: "AdminPassword123!",
      inviteCode: "short",
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("rejects mismatched inviteCode with 403", async () => {
    const res = await request(app).post("/api/v1/auth/register-admin").send({
      name: "Wrong Code Admin",
      email: adminEmail,
      password: "AdminPassword123!",
      inviteCode: "definitely-wrong-invite-code-999",
    });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it("registers ADMIN with valid inviteCode, creates audit log, and authorizes admin API", async () => {
    if (!env.ADMIN_INVITE_CODE) {
      return;
    }

    const res = await request(app).post("/api/v1/auth/register-admin").send({
      name: "Invited Admin",
      email: adminEmail,
      password: "AdminPassword123!",
      inviteCode: env.ADMIN_INVITE_CODE,
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe("ADMIN");

    const cookies = res.headers["set-cookie"] as unknown as string[] | undefined;
    expect(cookies?.length).toBeGreaterThan(0);

    const adminOverview = await request(app)
      .get("/api/v1/admin/overview")
      .set("Cookie", cookies!.join("; "));
    expect(adminOverview.status).toBe(200);

    const audit = await prisma.auditLog.findFirst({
      where: {
        actorId: res.body.data.user.id,
        action: "ADMIN_REGISTERED_WITH_INVITE",
      },
    });
    expect(audit).not.toBeNull();

    const dup = await request(app).post("/api/v1/auth/register-admin").send({
      name: "Invited Admin",
      email: adminEmail,
      password: "AdminPassword123!",
      inviteCode: env.ADMIN_INVITE_CODE,
    });
    expect(dup.status).toBe(409);
  });
});
