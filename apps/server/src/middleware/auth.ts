import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "@looksbay/auth";
import { prisma } from "@looksbay/db";
import type { Role } from "@looksbay/shared";
import { AppError } from "../lib/errors.js";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  role: Role;
  image: string | null;
}

export interface ActiveSellerContext {
  id: string;
  userId: string;
  handle: string;
  displayName: string;
  status: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      sellerProfile?: ActiveSellerContext;
    }
  }
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session?.user) {
    next(AppError.unauthenticated());
    return;
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      emailVerified: true,
      role: true,
      image: true,
      banned: true,
      banExpires: true,
    },
  });

  if (!dbUser) {
    next(AppError.unauthenticated());
    return;
  }

  if (dbUser.banned && (!dbUser.banExpires || dbUser.banExpires > new Date())) {
    next(AppError.forbidden("Your account has been suspended"));
    return;
  }

  req.user = {
    id: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    emailVerified: dbUser.emailVerified,
    role: dbUser.role,
    image: dbUser.image,
  };

  next();
}

export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(AppError.unauthenticated());
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(AppError.forbidden("Insufficient permissions"));
      return;
    }
    next();
  };
}

export async function requireActiveSeller(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user) {
    next(AppError.unauthenticated());
    return;
  }

  const sellerProfile = await prisma.sellerProfile.findUnique({
    where: { userId: req.user.id },
    select: {
      id: true,
      userId: true,
      handle: true,
      displayName: true,
      status: true,
    },
  });

  if (!sellerProfile || sellerProfile.status !== "APPROVED") {
    next(AppError.forbidden("An approved seller profile is required"));
    return;
  }

  req.sellerProfile = sellerProfile;
  next();
}
