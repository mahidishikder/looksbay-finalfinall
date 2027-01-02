import crypto from "node:crypto";
import { auth } from "@looksbay/auth";
import { prisma } from "@looksbay/db";
import type { RegisterAdminInput } from "@looksbay/shared";
import { env } from "../../env.js";
import { AppError } from "../../lib/errors.js";

function verifyInviteCode(submitted: string, configured: string): boolean {
  const digestA = crypto.createHash("sha256").update(submitted).digest();
  const digestB = crypto.createHash("sha256").update(configured).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export async function registerAdminWithInvite(
  input: RegisterAdminInput,
  headers: Headers
): Promise<{
  user: { id: string; name: string; email: string; role: "ADMIN" };
  setCookies: string[];
}> {
  const expectedCode = env.ADMIN_INVITE_CODE.trim();
  if (!expectedCode) {
    throw AppError.forbidden("Admin invite registration is disabled in this environment");
  }

  if (!verifyInviteCode(input.inviteCode, expectedCode)) {
    throw AppError.forbidden("Invalid admin invite key");
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });
  if (existing) {
    throw AppError.conflict("An account with this email already exists");
  }

  const authResponse = await auth.api.signUpEmail({
    body: {
      name: input.name,
      email: normalizedEmail,
      password: input.password,
      callbackURL: "/verify-email",
    },
    headers,
    asResponse: true,
  });

  if (!authResponse.ok) {
    const errBody = (await authResponse.json().catch(() => null)) as {
      message?: string;
    } | null;
    throw AppError.validation(errBody?.message || "Unable to create admin account");
  }

  const payload = (await authResponse.json().catch(() => null)) as {
    user?: { id: string; name: string; email: string };
  } | null;

  const createdUser = payload?.user;
  if (!createdUser?.id) {
    throw AppError.validation("Unable to finalize admin account");
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: createdUser.id },
      data: { role: "ADMIN" },
    });

    await tx.auditLog.create({
      data: {
        actorId: createdUser.id,
        action: "ADMIN_REGISTERED_WITH_INVITE",
        entity: "User",
        entityId: createdUser.id,
        meta: { email: normalizedEmail },
      },
    });
  });

  const setCookies =
    typeof authResponse.headers.getSetCookie === "function"
      ? authResponse.headers.getSetCookie()
      : [];

  return {
    user: {
      id: createdUser.id,
      name: createdUser.name,
      email: createdUser.email,
      role: "ADMIN",
    },
    setCookies,
  };
}
