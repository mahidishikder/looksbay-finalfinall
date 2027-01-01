import { prisma, Prisma } from "@looksbay/db";
import {
  canTransitionOrder,
  canTransitionPayout,
  canTransitionRefund,
  canTransitionSeller,
  canTransitionTemplate,
} from "@looksbay/shared";
import { AppError } from "../../lib/errors.js";
import { buildPaginationMeta } from "../../lib/response.js";
import { getPlatformSettings, updatePlatformSettingsRecord } from "../../lib/settings.js";
import { sendModerationNoticeEmail } from "../../providers/email.provider.js";
import { getPaymentProvider } from "../../providers/payment.provider.js";
import { getPublicAssetUrl } from "../../providers/storage.provider.js";
import { env } from "../../env.js";

export async function getAdminOverview() {
  const since30d = new Date();
  since30d.setUTCHours(0, 0, 0, 0);
  since30d.setUTCDate(since30d.getUTCDate() - 29);

  const [
    paidAgg,
    paidOrders30d,
    newUsers30d,
    totalUsers,
    pendingSellers,
    pendingTemplates,
    pendingVersions,
    pendingRefunds,
    pendingPayouts,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { status: "PAID" },
      _sum: { totalCents: true, commissionCents: true },
      _count: { id: true },
    }),
    prisma.order.findMany({
      where: { status: "PAID", paidAt: { gte: since30d } },
      select: { totalCents: true, commissionCents: true, paidAt: true },
    }),
    prisma.user.count({ where: { createdAt: { gte: since30d } } }),
    prisma.user.count(),
    prisma.sellerProfile.count({ where: { status: "PENDING" } }),
    prisma.template.count({ where: { status: "PENDING_REVIEW" } }),
    prisma.templateVersion.count({ where: { status: "PENDING_REVIEW" } }),
    prisma.refundRequest.count({ where: { status: "REQUESTED" } }),
    prisma.payout.count({ where: { status: { in: ["REQUESTED", "APPROVED"] } } }),
  ]);

  const seriesMap = new Map<
    string,
    { date: string; grossCents: number; commissionCents: number; ordersCount: number }
  >();
  for (let i = 0; i < 30; i++) {
    const d = new Date(since30d);
    d.setUTCDate(d.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    seriesMap.set(key, { date: key, grossCents: 0, commissionCents: 0, ordersCount: 0 });
  }

  for (const order of paidOrders30d) {
    if (!order.paidAt) continue;
    const key = order.paidAt.toISOString().slice(0, 10);
    const bucket = seriesMap.get(key);
    if (bucket) {
      bucket.grossCents += order.totalCents;
      bucket.commissionCents += order.commissionCents;
      bucket.ordersCount += 1;
    }
  }

  return {
    grossSalesCents: paidAgg._sum.totalCents ?? 0,
    commissionCents: paidAgg._sum.commissionCents ?? 0,
    paidOrdersCount: paidAgg._count.id,
    newUsers30d,
    totalUsers,
    pendingSellersCount: pendingSellers,
    pendingTemplatesCount: pendingTemplates,
    pendingVersionsCount: pendingVersions,
    pendingRefundsCount: pendingRefunds,
    pendingPayoutsCount: pendingPayouts,
    series: Array.from(seriesMap.values()),
  };
}

export async function listAdminUsers(query: {
  page: number;
  pageSize: number;
  q?: string;
  role?: string;
  banned?: boolean;
}) {
  const where: Prisma.UserWhereInput = {};
  if (query.role) where.role = query.role as "USER" | "SELLER" | "ADMIN";
  if (typeof query.banned === "boolean") where.banned = query.banned;
  if (query.q) {
    where.OR = [
      { name: { contains: query.q, mode: "insensitive" } },
      { email: { contains: query.q, mode: "insensitive" } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        role: true,
        banned: true,
        banReason: true,
        banExpires: true,
        createdAt: true,
        sellerProfile: { select: { id: true, handle: true, status: true } },
        _count: { select: { orders: true } },
      },
    }),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function banUser(
  actorId: string,
  userId: string,
  input: { reason: string; expiresAt?: string }
) {
  if (actorId === userId) {
    throw AppError.invalidState("Admins cannot ban themselves");
  }

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) throw AppError.notFound("User not found");
    if (user.role === "ADMIN") {
      throw AppError.forbidden("Cannot ban another admin user");
    }

    const updated = await tx.user.update({
      where: { id: userId },
      data: {
        banned: true,
        banReason: input.reason,
        banExpires: input.expiresAt ? new Date(input.expiresAt) : null,
      },
    });

    await tx.session.deleteMany({ where: { userId } });

    await tx.auditLog.create({
      data: {
        actorId,
        action: "USER_BANNED",
        entity: "User",
        entityId: userId,
        meta: { reason: input.reason, expiresAt: input.expiresAt ?? null },
      },
    });

    return updated;
  });
}

export async function unbanUser(actorId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) throw AppError.notFound("User not found");

    const updated = await tx.user.update({
      where: { id: userId },
      data: {
        banned: false,
        banReason: null,
        banExpires: null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: "USER_UNBANNED",
        entity: "User",
        entityId: userId,
      },
    });

    return updated;
  });
}

export async function listAdminSellers(query: {
  page: number;
  pageSize: number;
  status?: string;
  q?: string;
}) {
  const where: Prisma.SellerProfileWhereInput = {};
  if (query.status) where.status = query.status as Prisma.EnumSellerStatusFilter;
  if (query.q) {
    where.OR = [
      { handle: { contains: query.q, mode: "insensitive" } },
      { displayName: { contains: query.q, mode: "insensitive" } },
      { user: { email: { contains: query.q, mode: "insensitive" } } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.sellerProfile.count({ where }),
    prisma.sellerProfile.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        _count: { select: { templates: true } },
      },
    }),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function moderateSeller(
  actorId: string,
  sellerId: string,
  targetStatus: "APPROVED" | "REJECTED" | "SUSPENDED",
  reason?: string
) {
  const result = await prisma.$transaction(async (tx) => {
    const seller = await tx.sellerProfile.findUnique({
      where: { id: sellerId },
      include: { user: { select: { id: true, email: true, name: true, role: true } } },
    });
    if (!seller) throw AppError.notFound("Seller profile not found");

    if (!canTransitionSeller(seller.status, targetStatus)) {
      throw AppError.invalidState(
        `Cannot transition seller from ${seller.status} to ${targetStatus}`
      );
    }

    const updatedSeller = await tx.sellerProfile.update({
      where: { id: sellerId },
      data: {
        status: targetStatus,
        rejectionReason: targetStatus === "APPROVED" ? null : reason ?? null,
      },
    });

    if (seller.user.role !== "ADMIN") {
      await tx.user.update({
        where: { id: seller.userId },
        data: { role: targetStatus === "APPROVED" ? "SELLER" : "USER" },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId,
        action: `SELLER_${targetStatus}`,
        entity: "SellerProfile",
        entityId: sellerId,
        meta: reason ? { reason } : undefined,
      },
    });

    return { updatedSeller, user: seller.user };
  });

  sendModerationNoticeEmail({
    to: result.user.email,
    name: result.user.name,
    subject: `Your Looksbay seller status: ${targetStatus}`,
    heading: `Seller application ${targetStatus.toLowerCase()}`,
    message:
      targetStatus === "APPROVED"
        ? "your seller account has been approved! You can now publish templates and manage payouts from your Seller Dashboard."
        : `your seller profile status is now ${targetStatus.toLowerCase()}.${reason ? ` Note: ${reason}` : ""}`,
    ctaLabel: targetStatus === "APPROVED" ? "Open Seller Dashboard" : undefined,
    ctaHref: targetStatus === "APPROVED" ? `${env.WEB_URL}/seller` : undefined,
  }).catch(() => {});

  return result.updatedSeller;
}

export async function listAdminTemplates(query: {
  page: number;
  pageSize: number;
  status?: string;
  q?: string;
}) {
  const where: Prisma.TemplateWhereInput = {};
  if (query.status) where.status = query.status as Prisma.EnumTemplateStatusFilter;
  if (query.q) {
    where.OR = [
      { title: { contains: query.q, mode: "insensitive" } },
      { slug: { contains: query.q, mode: "insensitive" } },
      { seller: { displayName: { contains: query.q, mode: "insensitive" } } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.template.count({ where }),
    prisma.template.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        seller: { select: { id: true, handle: true, displayName: true } },
        media: { orderBy: { sortOrder: "asc" }, take: 1 },
        versions: { orderBy: { createdAt: "desc" }, take: 3 },
      },
    }),
  ]);

  return {
    items: items.map((t) => ({
      ...t,
      media: t.media.map((m) => ({ ...m, url: getPublicAssetUrl(m.key) })),
    })),
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function getAdminTemplateById(templateId: string) {
  const template = await prisma.template.findUnique({
    where: { id: templateId },
    include: {
      category: true,
      seller: {
        include: { user: { select: { id: true, name: true, email: true } } },
      },
      media: { orderBy: { sortOrder: "asc" } },
      versions: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!template) throw AppError.notFound("Template not found");

  return {
    ...template,
    media: template.media.map((m) => ({ ...m, url: getPublicAssetUrl(m.key) })),
  };
}

export async function moderateTemplate(
  actorId: string,
  templateId: string,
  targetStatus: "PUBLISHED" | "REJECTED" | "SUSPENDED",
  reason?: string
) {
  const result = await prisma.$transaction(async (tx) => {
    const template = await tx.template.findUnique({
      where: { id: templateId },
      include: {
        seller: { include: { user: { select: { email: true, name: true } } } },
      },
    });
    if (!template) throw AppError.notFound("Template not found");

    if (!canTransitionTemplate(template.status, targetStatus)) {
      throw AppError.invalidState(
        `Cannot transition template from ${template.status} to ${targetStatus}`
      );
    }

    const updated = await tx.template.update({
      where: { id: templateId },
      data: {
        status: targetStatus,
        rejectionReason: targetStatus === "PUBLISHED" ? null : reason ?? null,
        ...(targetStatus === "PUBLISHED" && !template.publishedAt
          ? { publishedAt: new Date() }
          : {}),
      },
    });

    if (targetStatus === "PUBLISHED") {
      await tx.templateVersion.updateMany({
        where: { templateId, status: "PENDING_REVIEW" },
        data: { status: "PUBLISHED" },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId,
        action: `TEMPLATE_${targetStatus}`,
        entity: "Template",
        entityId: templateId,
        meta: reason ? { reason } : undefined,
      },
    });

    return { updated, template };
  });

  sendModerationNoticeEmail({
    to: result.template.seller.user.email,
    name: result.template.seller.user.name,
    subject: `Template "${result.template.title}" is now ${targetStatus}`,
    heading: `Template review update`,
    message:
      targetStatus === "PUBLISHED"
        ? `your template "${result.template.title}" has been approved and is now live on the marketplace.`
        : `your template "${result.template.title}" status is now ${targetStatus.toLowerCase()}.${reason ? ` Reason: ${reason}` : ""}`,
  }).catch(() => {});

  return result.updated;
}

export async function toggleFeatureTemplate(
  actorId: string,
  templateId: string,
  isFeatured: boolean
) {
  return prisma.$transaction(async (tx) => {
    const template = await tx.template.findUnique({ where: { id: templateId } });
    if (!template) throw AppError.notFound("Template not found");

    const updated = await tx.template.update({
      where: { id: templateId },
      data: { isFeatured },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: isFeatured ? "TEMPLATE_FEATURED" : "TEMPLATE_UNFEATURED",
        entity: "Template",
        entityId: templateId,
      },
    });

    return updated;
  });
}

export async function moderateTemplateVersion(
  actorId: string,
  versionId: string,
  decision: "PUBLISHED" | "REJECTED"
) {
  return prisma.$transaction(async (tx) => {
    const version = await tx.templateVersion.findUnique({
      where: { id: versionId },
      include: { template: true },
    });
    if (!version) throw AppError.notFound("Template version not found");

    if (version.status !== "PENDING_REVIEW") {
      throw AppError.invalidState("Only pending versions can be reviewed");
    }

    if (decision === "PUBLISHED" && version.changes && typeof version.changes === "object") {
      const ch = version.changes as Record<string, unknown>;
      const updateData: Prisma.TemplateUpdateInput = {};
      if (typeof ch.title === "string") updateData.title = ch.title;
      if (typeof ch.summary === "string") updateData.summary = ch.summary;
      if (typeof ch.description === "string") updateData.description = ch.description;
      if (typeof ch.priceCents === "number") updateData.priceCents = ch.priceCents;
      if (ch.compareAtCents !== undefined) {
        updateData.compareAtCents = ch.compareAtCents as number | null;
      }
      if (ch.demoUrl !== undefined) {
        updateData.demoUrl = (ch.demoUrl as string | null) || null;
      }
      if (Array.isArray(ch.tags)) updateData.tags = ch.tags as string[];
      if (Array.isArray(ch.features)) updateData.features = ch.features as string[];
      if (typeof ch.categoryId === "string") {
        updateData.category = { connect: { id: ch.categoryId } };
      }

      if (Object.keys(updateData).length > 0) {
        await tx.template.update({
          where: { id: version.templateId },
          data: updateData,
        });
      }
    }

    const updatedVersion = await tx.templateVersion.update({
      where: { id: versionId },
      data: { status: decision },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: `VERSION_${decision}`,
        entity: "TemplateVersion",
        entityId: versionId,
        meta: { templateId: version.templateId, version: version.version },
      },
    });

    return updatedVersion;
  });
}

export async function listAdminCategories(query: { page: number; pageSize: number }) {
  const [total, items] = await Promise.all([
    prisma.category.count(),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: { _count: { select: { templates: true } } },
    }),
  ]);
  return { items, meta: buildPaginationMeta(query.page, query.pageSize, total) };
}

export async function createAdminCategory(
  actorId: string,
  input: { name: string; slug: string; sortOrder: number }
) {
  const existing = await prisma.category.findFirst({
    where: { OR: [{ name: input.name }, { slug: input.slug }] },
  });
  if (existing) throw AppError.conflict("Category name or slug already exists");

  return prisma.$transaction(async (tx) => {
    const category = await tx.category.create({ data: input });
    await tx.auditLog.create({
      data: {
        actorId,
        action: "CATEGORY_CREATED",
        entity: "Category",
        entityId: category.id,
        meta: input,
      },
    });
    return category;
  });
}

export async function updateAdminCategory(
  actorId: string,
  categoryId: string,
  input: { name?: string; slug?: string; sortOrder?: number }
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.category.findUnique({ where: { id: categoryId } });
    if (!existing) throw AppError.notFound("Category not found");

    const updated = await tx.category.update({
      where: { id: categoryId },
      data: input,
    });
    await tx.auditLog.create({
      data: {
        actorId,
        action: "CATEGORY_UPDATED",
        entity: "Category",
        entityId: categoryId,
        meta: input,
      },
    });
    return updated;
  });
}

export async function deleteAdminCategory(actorId: string, categoryId: string) {
  return prisma.$transaction(async (tx) => {
    const cat = await tx.category.findUnique({
      where: { id: categoryId },
      include: { _count: { select: { templates: true } } },
    });
    if (!cat) throw AppError.notFound("Category not found");
    if (cat._count.templates > 0) {
      throw AppError.conflict("Cannot delete category with existing templates");
    }

    await tx.category.delete({ where: { id: categoryId } });
    await tx.auditLog.create({
      data: {
        actorId,
        action: "CATEGORY_DELETED",
        entity: "Category",
        entityId: categoryId,
      },
    });
    return { deleted: true };
  });
}

export async function listAdminOrders(query: {
  page: number;
  pageSize: number;
  status?: string;
  q?: string;
}) {
  const where: Prisma.OrderWhereInput = {};
  if (query.status) where.status = query.status as Prisma.EnumOrderStatusFilter;
  if (query.q) {
    where.OR = [
      { number: { contains: query.q, mode: "insensitive" } },
      { buyer: { email: { contains: query.q, mode: "insensitive" } } },
      { template: { title: { contains: query.q, mode: "insensitive" } } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        buyer: { select: { id: true, name: true, email: true } },
        template: {
          select: {
            id: true,
            title: true,
            slug: true,
            seller: { select: { id: true, handle: true, displayName: true } },
          },
        },
        refund: true,
        fulfillment: true,
      },
    }),
  ]);

  return { items, meta: buildPaginationMeta(query.page, query.pageSize, total) };
}

export async function getAdminOrderById(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      buyer: { select: { id: true, name: true, email: true } },
      template: {
        include: { seller: { select: { id: true, handle: true, displayName: true } } },
      },
      license: true,
      fulfillment: true,
      refund: true,
      coupon: true,
    },
  });
  if (!order) throw AppError.notFound("Order not found");
  return order;
}

export async function listAdminRefunds(query: {
  page: number;
  pageSize: number;
  status?: string;
}) {
  const where: Prisma.RefundRequestWhereInput = {};
  if (query.status) where.status = query.status as Prisma.EnumRefundStatusFilter;

  const [total, items] = await Promise.all([
    prisma.refundRequest.count({ where }),
    prisma.refundRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        order: {
          include: {
            buyer: { select: { id: true, name: true, email: true } },
            template: {
              select: {
                id: true,
                title: true,
                slug: true,
                seller: { select: { id: true, displayName: true } },
              },
            },
          },
        },
      },
    }),
  ]);

  return { items, meta: buildPaginationMeta(query.page, query.pageSize, total) };
}

export async function approveRefund(actorId: string, refundId: string, note?: string) {
  const refundRecord = await prisma.refundRequest.findUnique({
    where: { id: refundId },
    include: { order: { include: { template: true } } },
  });
  if (!refundRecord) throw AppError.notFound("Refund request not found");

  if (!canTransitionRefund(refundRecord.status, "APPROVED")) {
    throw AppError.invalidState("Refund request has already been resolved");
  }

  if (!canTransitionOrder(refundRecord.order.status, "REFUNDED")) {
    throw AppError.invalidState("Order cannot be refunded from its current state");
  }

  if (
    refundRecord.order.provider &&
    refundRecord.order.provider !== "free" &&
    refundRecord.order.providerRef &&
    refundRecord.order.totalCents > 0
  ) {
    const provider = getPaymentProvider(
      refundRecord.order.provider as "mock" | "sslcommerz" | "stripe"
    );
    await provider.refund(refundRecord.order.providerRef, refundRecord.order.totalCents);
  }

  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const updatedRefund = await tx.refundRequest.update({
      where: { id: refundId },
      data: { status: "APPROVED", adminNote: note ?? null },
    });

    await tx.order.update({
      where: { id: refundRecord.orderId },
      data: { status: "REFUNDED" },
    });

    await tx.license.updateMany({
      where: { orderId: refundRecord.orderId, revokedAt: null },
      data: { revokedAt: now },
    });

    if (refundRecord.order.sellerNetCents > 0) {
      const originalCredit = await tx.ledgerEntry.findUnique({
        where: {
          orderId_type: { orderId: refundRecord.orderId, type: "SALE_CREDIT" },
        },
      });

      // Match original credit's availableAt so refunds during hold cancel held funds
      await tx.ledgerEntry.create({
        data: {
          sellerId: refundRecord.order.template.sellerId,
          type: "REFUND_DEBIT",
          amountCents: -refundRecord.order.sellerNetCents,
          availableAt: originalCredit ? originalCredit.availableAt : now,
          orderId: refundRecord.orderId,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId,
        action: "REFUND_APPROVED",
        entity: "RefundRequest",
        entityId: refundId,
        meta: { orderId: refundRecord.orderId, note: note ?? null },
      },
    });

    return updatedRefund;
  });
}

export async function rejectRefund(actorId: string, refundId: string, reason: string) {
  return prisma.$transaction(async (tx) => {
    const refundRecord = await tx.refundRequest.findUnique({ where: { id: refundId } });
    if (!refundRecord) throw AppError.notFound("Refund request not found");

    if (!canTransitionRefund(refundRecord.status, "REJECTED")) {
      throw AppError.invalidState("Refund request has already been resolved");
    }

    const updated = await tx.refundRequest.update({
      where: { id: refundId },
      data: { status: "REJECTED", adminNote: reason },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: "REFUND_REJECTED",
        entity: "RefundRequest",
        entityId: refundId,
        meta: { reason },
      },
    });

    return updated;
  });
}

export async function listAdminPayouts(query: {
  page: number;
  pageSize: number;
  status?: string;
}) {
  const where: Prisma.PayoutWhereInput = {};
  if (query.status) where.status = query.status as Prisma.EnumPayoutStatusFilter;

  const [total, items] = await Promise.all([
    prisma.payout.count({ where }),
    prisma.payout.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        seller: {
          select: {
            id: true,
            handle: true,
            displayName: true,
            user: { select: { email: true } },
          },
        },
      },
    }),
  ]);

  return { items, meta: buildPaginationMeta(query.page, query.pageSize, total) };
}

export async function approveAdminPayout(actorId: string, payoutId: string) {
  return prisma.$transaction(async (tx) => {
    const payout = await tx.payout.findUnique({ where: { id: payoutId } });
    if (!payout) throw AppError.notFound("Payout not found");
    if (!canTransitionPayout(payout.status, "APPROVED")) {
      throw AppError.invalidState(`Cannot approve payout in status ${payout.status}`);
    }

    const updated = await tx.payout.update({
      where: { id: payoutId },
      data: { status: "APPROVED" },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: "PAYOUT_APPROVED",
        entity: "Payout",
        entityId: payoutId,
      },
    });

    return updated;
  });
}

export async function markAdminPayoutPaid(
  actorId: string,
  payoutId: string,
  input: { reference: string; note?: string }
) {
  return prisma.$transaction(async (tx) => {
    const payout = await tx.payout.findUnique({ where: { id: payoutId } });
    if (!payout) throw AppError.notFound("Payout not found");
    if (!canTransitionPayout(payout.status, "PAID")) {
      throw AppError.invalidState(`Cannot mark payout paid from status ${payout.status}`);
    }

    const updated = await tx.payout.update({
      where: { id: payoutId },
      data: {
        status: "PAID",
        reference: input.reference,
        note: input.note ?? null,
        paidAt: new Date(),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: "PAYOUT_PAID",
        entity: "Payout",
        entityId: payoutId,
        meta: { reference: input.reference },
      },
    });

    return updated;
  });
}

export async function rejectAdminPayout(actorId: string, payoutId: string, reason: string) {
  return prisma.$transaction(async (tx) => {
    const payout = await tx.payout.findUnique({ where: { id: payoutId } });
    if (!payout) throw AppError.notFound("Payout not found");
    if (!canTransitionPayout(payout.status, "REJECTED")) {
      throw AppError.invalidState(`Cannot reject payout in status ${payout.status}`);
    }

    const now = new Date();
    const updated = await tx.payout.update({
      where: { id: payoutId },
      data: { status: "REJECTED", note: reason },
    });

    await tx.ledgerEntry.create({
      data: {
        sellerId: payout.sellerId,
        type: "PAYOUT_REVERSAL",
        amountCents: payout.amountCents,
        availableAt: now,
        payoutId: payout.id,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: "PAYOUT_REJECTED",
        entity: "Payout",
        entityId: payoutId,
        meta: { reason },
      },
    });

    return updated;
  });
}

export async function listAdminReviews(query: {
  page: number;
  pageSize: number;
  hidden?: boolean;
}) {
  const where: Prisma.ReviewWhereInput = {};
  if (typeof query.hidden === "boolean") where.hidden = query.hidden;

  const [total, items] = await Promise.all([
    prisma.review.count({ where }),
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        user: { select: { id: true, name: true, email: true } },
        template: { select: { id: true, title: true, slug: true } },
      },
    }),
  ]);

  return { items, meta: buildPaginationMeta(query.page, query.pageSize, total) };
}

export async function updateAdminReviewVisibility(
  actorId: string,
  reviewId: string,
  hidden: boolean
) {
  return prisma.$transaction(async (tx) => {
    const review = await tx.review.findUnique({ where: { id: reviewId } });
    if (!review) throw AppError.notFound("Review not found");

    const updated = await tx.review.update({
      where: { id: reviewId },
      data: { hidden },
    });

    const agg = await tx.review.aggregate({
      where: { templateId: review.templateId, hidden: false },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await tx.template.update({
      where: { id: review.templateId },
      data: {
        ratingAvg: Number((agg._avg.rating ?? 0).toFixed(2)),
        ratingCount: agg._count.rating,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: hidden ? "REVIEW_HIDDEN" : "REVIEW_RESTORED",
        entity: "Review",
        entityId: reviewId,
      },
    });

    return updated;
  });
}

export async function listAdminTickets(query: {
  page: number;
  pageSize: number;
  status?: string;
  q?: string;
}) {
  const where: Prisma.TicketWhereInput = {};
  if (query.status) where.status = query.status as Prisma.EnumTicketStatusFilter;
  if (query.q) {
    where.OR = [
      { subject: { contains: query.q, mode: "insensitive" } },
      { user: { email: { contains: query.q, mode: "insensitive" } } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.ticket.count({ where }),
    prisma.ticket.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        user: { select: { id: true, name: true, email: true } },
        template: { select: { id: true, title: true, slug: true } },
        _count: { select: { messages: true } },
      },
    }),
  ]);

  return { items, meta: buildPaginationMeta(query.page, query.pageSize, total) };
}

export async function getAdminSettings() {
  return getPlatformSettings();
}

export async function updateAdminSettings(
  actorId: string,
  patch: { commissionBps?: number; holdDays?: number; minPayoutCents?: number }
) {
  return updatePlatformSettingsRecord(actorId, patch);
}

export async function listAdminAuditLogs(query: {
  page: number;
  pageSize: number;
  entity?: string;
  action?: string;
}) {
  const where: Prisma.AuditLogWhereInput = {};
  if (query.entity) where.entity = query.entity;
  if (query.action) where.action = { contains: query.action, mode: "insensitive" };

  const [total, items] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        actor: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);

  return { items, meta: buildPaginationMeta(query.page, query.pageSize, total) };
}
