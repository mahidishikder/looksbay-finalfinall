import { prisma, Prisma } from "@looksbay/db";
import {
  canTransitionFulfillment,
  canTransitionSeller,
  canTransitionTemplate,
  parseSortParam,
} from "@looksbay/shared";
import { decryptJson, encryptJson } from "../../lib/crypto.js";
import { AppError } from "../../lib/errors.js";
import { buildPaginationMeta } from "../../lib/response.js";
import { getPlatformSettings } from "../../lib/settings.js";
import {
  createPresignedUploadUrl,
  deleteStorageObject,
  getPublicAssetUrl,
  verifyUploadedObject,
} from "../../providers/storage.provider.js";

function slugifyTitle(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

async function generateUniqueTemplateSlug(baseSlug: string): Promise<string> {
  const clean = slugifyTitle(baseSlug) || `template-${Date.now()}`;
  const existing = await prisma.template.findUnique({ where: { slug: clean }, select: { id: true } });
  if (!existing) return clean;
  return `${clean}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function getMySellerApplication(userId: string) {
  const profile = await prisma.sellerProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      handle: true,
      displayName: true,
      bio: true,
      website: true,
      portfolioUrl: true,
      status: true,
      rejectionReason: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  return profile;
}

export async function applyAsSeller(
  user: { id: string; emailVerified: boolean },
  input: {
    handle: string;
    displayName: string;
    bio: string;
    website?: string;
    portfolioUrl: string;
  }
) {
  if (!user.emailVerified) {
    throw AppError.forbidden("Please verify your email address before applying as a seller");
  }

  const handleTaken = await prisma.sellerProfile.findFirst({
    where: {
      handle: input.handle,
      userId: { not: user.id },
    },
    select: { id: true },
  });
  if (handleTaken) {
    throw AppError.conflict("This seller handle is already taken");
  }

  const existing = await prisma.sellerProfile.findUnique({
    where: { userId: user.id },
  });

  if (existing) {
    if (existing.status === "APPROVED" || existing.status === "PENDING") {
      throw AppError.conflict(`Seller application is already ${existing.status.toLowerCase()}`);
    }
    if (!canTransitionSeller(existing.status, "PENDING")) {
      throw AppError.forbidden("Suspended seller accounts cannot reapply");
    }

    return prisma.sellerProfile.update({
      where: { id: existing.id },
      data: {
        handle: input.handle,
        displayName: input.displayName,
        bio: input.bio,
        website: input.website || null,
        portfolioUrl: input.portfolioUrl,
        status: "PENDING",
        rejectionReason: null,
      },
    });
  }

  return prisma.sellerProfile.create({
    data: {
      userId: user.id,
      handle: input.handle,
      displayName: input.displayName,
      bio: input.bio,
      website: input.website || null,
      portfolioUrl: input.portfolioUrl,
      status: "PENDING",
    },
  });
}

export async function getSellerProfileDetail(sellerId: string) {
  const profile = await prisma.sellerProfile.findUnique({
    where: { id: sellerId },
  });
  if (!profile) {
    throw AppError.notFound("Seller profile not found");
  }

  const payoutMethod = profile.payoutMethod
    ? decryptJson<{ type: string; accountLabel: string; accountDetails: string }>(
        profile.payoutMethod
      )
    : null;

  return {
    id: profile.id,
    handle: profile.handle,
    displayName: profile.displayName,
    bio: profile.bio,
    website: profile.website,
    portfolioUrl: profile.portfolioUrl,
    status: profile.status,
    payoutMethod: payoutMethod
      ? {
          type: payoutMethod.type,
          accountLabel: payoutMethod.accountLabel,
          accountDetailsMasked:
            payoutMethod.accountDetails.length > 4
              ? `••••${payoutMethod.accountDetails.slice(-4)}`
              : "••••",
        }
      : null,
    createdAt: profile.createdAt,
  };
}

export async function updateSellerProfileDetail(
  sellerId: string,
  input: {
    displayName?: string;
    handle?: string;
    bio?: string;
    website?: string | null;
    portfolioUrl?: string | null;
    payoutMethod?: { type: string; accountLabel: string; accountDetails: string };
  }
) {
  if (input.handle) {
    const taken = await prisma.sellerProfile.findFirst({
      where: { handle: input.handle, id: { not: sellerId } },
      select: { id: true },
    });
    if (taken) {
      throw AppError.conflict("Seller handle is already in use");
    }
  }

  await prisma.sellerProfile.update({
    where: { id: sellerId },
    data: {
      ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
      ...(input.handle !== undefined ? { handle: input.handle } : {}),
      ...(input.bio !== undefined ? { bio: input.bio } : {}),
      ...(input.website !== undefined ? { website: input.website || null } : {}),
      ...(input.portfolioUrl !== undefined ? { portfolioUrl: input.portfolioUrl || null } : {}),
      ...(input.payoutMethod !== undefined
        ? {
            payoutMethod: encryptJson(input.payoutMethod) as unknown as Prisma.InputJsonValue,
          }
        : {}),
    },
  });

  return getSellerProfileDetail(sellerId);
}

export async function computeSellerBalance(
  sellerId: string,
  tx: Prisma.TransactionClient | typeof prisma = prisma
) {
  const now = new Date();
  const [availableAgg, pendingAgg, lifetimeAgg, settings] = await Promise.all([
    tx.ledgerEntry.aggregate({
      where: { sellerId, availableAt: { lte: now } },
      _sum: { amountCents: true },
    }),
    tx.ledgerEntry.aggregate({
      where: { sellerId, availableAt: { gt: now } },
      _sum: { amountCents: true },
    }),
    tx.ledgerEntry.aggregate({
      where: {
        sellerId,
        type: { in: ["SALE_CREDIT", "REFUND_DEBIT", "ADJUSTMENT"] },
      },
      _sum: { amountCents: true },
    }),
    getPlatformSettings(tx),
  ]);

  return {
    availableCents: availableAgg._sum.amountCents ?? 0,
    pendingCents: pendingAgg._sum.amountCents ?? 0,
    lifetimeCents: lifetimeAgg._sum.amountCents ?? 0,
    minPayoutCents: settings.minPayoutCents,
  };
}

export async function getSellerOverview(
  sellerId: string,
  range: "7d" | "30d" | "90d" | "1y"
) {
  const days = range === "7d" ? 7 : range === "30d" ? 30 : range === "90d" ? 90 : 365;
  const startDate = new Date();
  startDate.setUTCHours(0, 0, 0, 0);
  startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

  const [orders, templateStats, balance, topTemplates] = await Promise.all([
    prisma.order.findMany({
      where: {
        template: { sellerId },
        status: "PAID",
        paidAt: { gte: startDate },
      },
      select: {
        totalCents: true,
        sellerNetCents: true,
        paidAt: true,
      },
      orderBy: { paidAt: "asc" },
    }),
    prisma.template.aggregate({
      where: { sellerId },
      _sum: { viewCount: true, salesCount: true },
      _avg: { ratingAvg: true },
    }),
    computeSellerBalance(sellerId),
    prisma.template.findMany({
      where: { sellerId },
      orderBy: { salesCount: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        slug: true,
        priceCents: true,
        salesCount: true,
        viewCount: true,
        ratingAvg: true,
        status: true,
      },
    }),
  ]);

  const bucketMap = new Map<
    string,
    { date: string; grossCents: number; netCents: number; salesCount: number }
  >();
  for (let i = 0; i < days; i++) {
    const d = new Date(startDate);
    d.setUTCDate(d.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    bucketMap.set(key, { date: key, grossCents: 0, netCents: 0, salesCount: 0 });
  }

  let grossCents = 0;
  let netCents = 0;
  for (const order of orders) {
    grossCents += order.totalCents;
    netCents += order.sellerNetCents;
    if (order.paidAt) {
      const key = order.paidAt.toISOString().slice(0, 10);
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.grossCents += order.totalCents;
        bucket.netCents += order.sellerNetCents;
        bucket.salesCount += 1;
      }
    }
  }

  const totalViews = templateStats._sum.viewCount ?? 0;
  const totalSales = templateStats._sum.salesCount ?? 0;
  const conversionRate =
    totalViews > 0 ? Number(((totalSales / totalViews) * 100).toFixed(2)) : 0;

  return {
    range,
    grossCents,
    netCents,
    salesCount: orders.length,
    totalSales,
    viewCount: totalViews,
    conversionRate,
    averageRating: Number((templateStats._avg.ratingAvg ?? 0).toFixed(2)),
    availableBalanceCents: balance.availableCents,
    pendingBalanceCents: balance.pendingCents,
    series: Array.from(bucketMap.values()),
    topTemplates,
  };
}

const SELLER_TEMPLATE_SORTS = ["createdAt", "updatedAt", "priceCents", "salesCount"] as const;

export async function listSellerTemplates(
  sellerId: string,
  query: { page: number; pageSize: number; status?: string; q?: string; sort?: string }
) {
  const where: Prisma.TemplateWhereInput = { sellerId };
  if (query.status) {
    where.status = query.status as Prisma.EnumTemplateStatusFilter;
  }
  if (query.q) {
    where.OR = [
      { title: { contains: query.q, mode: "insensitive" } },
      { slug: { contains: query.q, mode: "insensitive" } },
    ];
  }

  const { field, direction } = parseSortParam(
    query.sort,
    SELLER_TEMPLATE_SORTS,
    "updatedAt",
    "desc"
  );

  const [total, items] = await Promise.all([
    prisma.template.count({ where }),
    prisma.template.findMany({
      where,
      orderBy: { [field]: direction },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        category: { select: { id: true, name: true, slug: true } },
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

export async function getSellerTemplateById(sellerId: string, templateId: string) {
  const template = await prisma.template.findFirst({
    where: { id: templateId, sellerId },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      media: { orderBy: { sortOrder: "asc" } },
      versions: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!template) {
    throw AppError.notFound("Template not found");
  }

  return {
    ...template,
    media: template.media.map((m) => ({ ...m, url: getPublicAssetUrl(m.key) })),
  };
}

export async function createSellerTemplate(
  sellerId: string,
  input: {
    title: string;
    slug?: string;
    categoryId: string;
    summary: string;
    description: string;
    platform: Prisma.EnumPlatformFilter extends never ? never : "SQUARESPACE" | "WORDPRESS" | "SHOPIFY" | "WIX" | "WEBFLOW" | "NEXTJS" | "HTML" | "OTHER";
    deliveryType: "DOWNLOAD" | "TRANSFER";
    priceCents: number;
    compareAtCents?: number | null;
    demoUrl?: string | null;
    tags: string[];
    features: string[];
  }
) {
  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  if (!category) {
    throw AppError.notFound("Category not found");
  }

  const slug = await generateUniqueTemplateSlug(input.slug || input.title);

  return prisma.template.create({
    data: {
      sellerId,
      categoryId: input.categoryId,
      title: input.title,
      slug,
      summary: input.summary,
      description: input.description,
      platform: input.platform,
      deliveryType: input.deliveryType,
      priceCents: input.priceCents,
      compareAtCents: input.compareAtCents ?? null,
      demoUrl: input.demoUrl || null,
      tags: input.tags,
      features: input.features,
      status: "DRAFT",
    },
  });
}

export async function updateSellerTemplate(
  sellerId: string,
  templateId: string,
  input: Record<string, unknown> & { changelog?: string }
) {
  const template = await prisma.template.findFirst({
    where: { id: templateId, sellerId },
  });
  if (!template) {
    throw AppError.notFound("Template not found");
  }

  if (template.status === "SUSPENDED") {
    throw AppError.forbidden("Suspended templates cannot be modified");
  }

  if (input.categoryId && typeof input.categoryId === "string") {
    const cat = await prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!cat) throw AppError.notFound("Category not found");
  }

  // Editing a published template's price or content creates a PENDING_REVIEW TemplateVersion;
  // live listing stays unchanged until an admin approves the new version.
  if (template.status === "PUBLISHED") {
    const versionCount = await prisma.templateVersion.count({
      where: { templateId: template.id },
    });
    const nextVersionNumber = `1.${versionCount + 1}.0`;
    const { changelog, ...pendingChanges } = input;

    const pendingVersion = await prisma.templateVersion.create({
      data: {
        templateId: template.id,
        version: nextVersionNumber,
        changelog: changelog ?? "Updated template pricing or details (pending review)",
        changes: pendingChanges as Prisma.InputJsonValue,
        status: "PENDING_REVIEW",
      },
    });

    return {
      queuedForReview: true,
      version: pendingVersion,
      template,
    };
  }

  const updateData: Prisma.TemplateUpdateInput = {};
  if (typeof input.title === "string") updateData.title = input.title;
  if (typeof input.summary === "string") updateData.summary = input.summary;
  if (typeof input.description === "string") updateData.description = input.description;
  if (typeof input.categoryId === "string") {
    updateData.category = { connect: { id: input.categoryId } };
  }
  if (typeof input.platform === "string") {
    updateData.platform = input.platform as "SQUARESPACE" | "WORDPRESS" | "SHOPIFY" | "WIX" | "WEBFLOW" | "NEXTJS" | "HTML" | "OTHER";
  }
  if (typeof input.deliveryType === "string") {
    updateData.deliveryType = input.deliveryType as "DOWNLOAD" | "TRANSFER";
  }
  if (typeof input.priceCents === "number") updateData.priceCents = input.priceCents;
  if (input.compareAtCents !== undefined) {
    updateData.compareAtCents = input.compareAtCents as number | null;
  }
  if (input.demoUrl !== undefined) {
    updateData.demoUrl = (input.demoUrl as string | null) || null;
  }
  if (Array.isArray(input.tags)) updateData.tags = input.tags as string[];
  if (Array.isArray(input.features)) updateData.features = input.features as string[];

  const updated = await prisma.template.update({
    where: { id: template.id },
    data: updateData,
  });

  return {
    queuedForReview: false,
    template: updated,
  };
}

export async function deleteSellerDraftTemplate(sellerId: string, templateId: string) {
  const template = await prisma.template.findFirst({
    where: { id: templateId, sellerId },
    include: {
      _count: { select: { orders: true } },
      media: true,
      versions: true,
    },
  });

  if (!template) {
    throw AppError.notFound("Template not found");
  }

  if (template.status !== "DRAFT" || template._count.orders > 0) {
    throw AppError.invalidState("Only never-sold draft templates can be deleted");
  }

  await prisma.template.delete({ where: { id: template.id } });

  for (const media of template.media) {
    deleteStorageObject("image", media.key).catch(() => {});
  }
  for (const version of template.versions) {
    if (version.fileKey) {
      deleteStorageObject("zip", version.fileKey).catch(() => {});
    }
  }

  return { deleted: true };
}

export async function presignSellerUpload(
  sellerId: string,
  input: { kind: "image" | "zip"; fileName: string; mime: string; size: number }
) {
  return createPresignedUploadUrl({
    kind: input.kind,
    sellerId,
    fileName: input.fileName,
    mime: input.mime,
    size: input.size,
  });
}

export async function attachTemplateMedia(
  sellerId: string,
  templateId: string,
  input: { key: string; alt?: string; sortOrder?: number }
) {
  const template = await prisma.template.findFirst({
    where: { id: templateId, sellerId },
  });
  if (!template) {
    throw AppError.notFound("Template not found");
  }

  if (!input.key.includes(`/${sellerId}/`)) {
    throw AppError.forbidden("Storage key does not belong to this seller");
  }

  await verifyUploadedObject({ kind: "image", key: input.key });

  const mediaCount = await prisma.templateMedia.count({ where: { templateId } });
  const media = await prisma.templateMedia.create({
    data: {
      templateId,
      key: input.key,
      alt: input.alt ?? null,
      sortOrder: input.sortOrder ?? mediaCount,
    },
  });

  return {
    ...media,
    url: getPublicAssetUrl(media.key),
  };
}

export async function removeTemplateMedia(
  sellerId: string,
  templateId: string,
  mediaId: string
) {
  const media = await prisma.templateMedia.findFirst({
    where: { id: mediaId, templateId, template: { sellerId } },
  });
  if (!media) {
    throw AppError.notFound("Media item not found");
  }

  await prisma.templateMedia.delete({ where: { id: media.id } });
  await deleteStorageObject("image", media.key).catch(() => {});
  return { deleted: true };
}

export async function addTemplateVersion(
  sellerId: string,
  templateId: string,
  input: { version: string; fileKey?: string | null; changelog?: string }
) {
  const template = await prisma.template.findFirst({
    where: { id: templateId, sellerId },
  });
  if (!template) {
    throw AppError.notFound("Template not found");
  }

  const dupVersion = await prisma.templateVersion.findUnique({
    where: { templateId_version: { templateId, version: input.version } },
  });
  if (dupVersion) {
    throw AppError.conflict(`Version ${input.version} already exists`);
  }

  let fileSize: number | null = null;
  if (template.deliveryType === "DOWNLOAD") {
    if (!input.fileKey) {
      throw AppError.validation("ZIP fileKey is required for DOWNLOAD templates");
    }
    if (!input.fileKey.includes(`/${sellerId}/`)) {
      throw AppError.forbidden("Storage key does not belong to this seller");
    }
    const verified = await verifyUploadedObject({ kind: "zip", key: input.fileKey });
    fileSize = verified.size;
  }

  return prisma.templateVersion.create({
    data: {
      templateId,
      version: input.version,
      fileKey: input.fileKey ?? null,
      fileSize,
      changelog: input.changelog ?? null,
      status: "PENDING_REVIEW",
    },
  });
}

export async function submitTemplateForReview(sellerId: string, templateId: string) {
  const template = await prisma.template.findFirst({
    where: { id: templateId, sellerId },
    include: {
      _count: { select: { media: true } },
      versions: true,
    },
  });

  if (!template) {
    throw AppError.notFound("Template not found");
  }

  if (!canTransitionTemplate(template.status, "PENDING_REVIEW")) {
    throw AppError.invalidState(`Cannot submit template from status ${template.status}`);
  }

  if (template._count.media === 0) {
    throw AppError.validation("Please upload at least one preview image before submitting");
  }

  if (
    template.deliveryType === "DOWNLOAD" &&
    !template.versions.some((v) => Boolean(v.fileKey))
  ) {
    throw AppError.validation("Please upload a template ZIP version before submitting");
  }

  return prisma.template.update({
    where: { id: template.id },
    data: {
      status: "PENDING_REVIEW",
      rejectionReason: null,
    },
  });
}

export async function unpublishSellerTemplate(sellerId: string, templateId: string) {
  const template = await prisma.template.findFirst({
    where: { id: templateId, sellerId },
  });
  if (!template) {
    throw AppError.notFound("Template not found");
  }

  if (!canTransitionTemplate(template.status, "UNPUBLISHED")) {
    throw AppError.invalidState("Only published templates can be unpublished");
  }

  return prisma.template.update({
    where: { id: template.id },
    data: { status: "UNPUBLISHED" },
  });
}

export async function listSellerSales(
  sellerId: string,
  query: { page: number; pageSize: number; q?: string }
) {
  const where: Prisma.OrderWhereInput = {
    template: { sellerId },
    status: { in: ["PAID", "REFUNDED"] },
  };
  if (query.q) {
    where.OR = [
      { number: { contains: query.q, mode: "insensitive" } },
      { template: { title: { contains: query.q, mode: "insensitive" } } },
    ];
  }

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        template: { select: { id: true, title: true, slug: true, deliveryType: true } },
        buyer: { select: { id: true, name: true } },
        fulfillment: { select: { status: true } },
      },
    }),
  ]);

  return {
    items: orders,
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function listSellerFulfillments(
  sellerId: string,
  query: { page: number; pageSize: number; status?: string }
) {
  const where: Prisma.FulfillmentWhereInput = {
    order: { template: { sellerId }, status: "PAID" },
  };
  if (query.status) {
    where.status = query.status as Prisma.EnumFulfillmentStatusFilter;
  }

  const [total, items] = await Promise.all([
    prisma.fulfillment.count({ where }),
    prisma.fulfillment.findMany({
      where,
      orderBy: { order: { paidAt: "desc" } },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        order: {
          select: {
            id: true,
            number: true,
            paidAt: true,
            buyer: { select: { id: true, name: true } },
            template: { select: { id: true, title: true, slug: true, platform: true } },
          },
        },
      },
    }),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function markFulfillmentDelivered(
  sellerId: string,
  fulfillmentId: string,
  note?: string
) {
  const fulfillment = await prisma.fulfillment.findFirst({
    where: {
      id: fulfillmentId,
      order: { template: { sellerId }, status: "PAID" },
    },
  });

  if (!fulfillment) {
    throw AppError.notFound("Fulfillment record not found");
  }

  if (!canTransitionFulfillment(fulfillment.status, "DELIVERED")) {
    throw AppError.invalidState(
      `Fulfillment cannot be marked delivered from status ${fulfillment.status}`
    );
  }

  return prisma.fulfillment.update({
    where: { id: fulfillment.id },
    data: {
      status: "DELIVERED",
      note: note ?? null,
      deliveredAt: new Date(),
    },
  });
}

export async function listSellerReviews(
  sellerId: string,
  query: { page: number; pageSize: number }
) {
  const where: Prisma.ReviewWhereInput = { template: { sellerId } };

  const [total, items] = await Promise.all([
    prisma.review.count({ where }),
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        template: { select: { id: true, title: true, slug: true } },
        user: { select: { id: true, name: true, image: true } },
      },
    }),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function replyToSellerReview(
  sellerId: string,
  reviewId: string,
  reply: string
) {
  const review = await prisma.review.findFirst({
    where: { id: reviewId, template: { sellerId } },
  });
  if (!review) {
    throw AppError.notFound("Review not found");
  }

  return prisma.review.update({
    where: { id: review.id },
    data: { sellerReply: reply },
  });
}

export async function listSellerCoupons(
  sellerId: string,
  query: { page: number; pageSize: number }
) {
  const where: Prisma.CouponWhereInput = { sellerId };
  const [total, items] = await Promise.all([
    prisma.coupon.count({ where }),
    prisma.coupon.findMany({
      where,
      orderBy: { code: "asc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function createSellerCoupon(
  sellerId: string,
  input: {
    code: string;
    type: "PERCENT" | "FIXED";
    value: number;
    maxUses?: number | null;
    expiresAt?: string | null;
    active: boolean;
  }
) {
  const existing = await prisma.coupon.findUnique({ where: { code: input.code } });
  if (existing) {
    throw AppError.conflict("Coupon code already exists");
  }

  return prisma.coupon.create({
    data: {
      sellerId,
      code: input.code,
      type: input.type,
      value: input.value,
      maxUses: input.maxUses ?? null,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      active: input.active,
    },
  });
}

export async function updateSellerCoupon(
  sellerId: string,
  couponId: string,
  input: { active?: boolean; maxUses?: number | null; expiresAt?: string | null }
) {
  const coupon = await prisma.coupon.findFirst({
    where: { id: couponId, sellerId },
  });
  if (!coupon) {
    throw AppError.notFound("Coupon not found");
  }

  return prisma.coupon.update({
    where: { id: coupon.id },
    data: {
      ...(input.active !== undefined ? { active: input.active } : {}),
      ...(input.maxUses !== undefined ? { maxUses: input.maxUses } : {}),
      ...(input.expiresAt !== undefined
        ? { expiresAt: input.expiresAt ? new Date(input.expiresAt) : null }
        : {}),
    },
  });
}

export async function listSellerLedger(
  sellerId: string,
  query: { page: number; pageSize: number }
) {
  const where: Prisma.LedgerEntryWhereInput = { sellerId };
  const [total, items] = await Promise.all([
    prisma.ledgerEntry.count({ where }),
    prisma.ledgerEntry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function listSellerPayouts(
  sellerId: string,
  query: { page: number; pageSize: number }
) {
  const where: Prisma.PayoutWhereInput = { sellerId };
  const [total, items] = await Promise.all([
    prisma.payout.count({ where }),
    prisma.payout.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function requestSellerPayout(sellerId: string, amountCents: number) {
  return prisma.$transaction(
    async (tx) => {
      const seller = await tx.sellerProfile.findUnique({
        where: { id: sellerId },
        select: { payoutMethod: true, status: true },
      });

      if (!seller || seller.status !== "APPROVED") {
        throw AppError.forbidden("Seller account is not approved");
      }

      if (!seller.payoutMethod) {
        throw AppError.invalidState("Configure your payout method in Seller Settings first");
      }

      const balance = await computeSellerBalance(sellerId, tx);

      if (amountCents < balance.minPayoutCents) {
        throw AppError.invalidState(
          `Minimum payout amount is ${balance.minPayoutCents} cents`
        );
      }

      if (amountCents > balance.availableCents) {
        throw AppError.insufficientBalance("Requested payout exceeds available balance");
      }

      const now = new Date();
      const payout = await tx.payout.create({
        data: {
          sellerId,
          amountCents,
          status: "REQUESTED",
        },
      });

      await tx.ledgerEntry.create({
        data: {
          sellerId,
          type: "PAYOUT_DEBIT",
          amountCents: -amountCents,
          availableAt: now,
          payoutId: payout.id,
        },
      });

      return payout;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );
}

export async function listSellerTickets(
  sellerId: string,
  query: { page: number; pageSize: number; status?: string }
) {
  const where: Prisma.TicketWhereInput = {
    template: { sellerId },
  };
  if (query.status) {
    where.status = query.status as Prisma.EnumTicketStatusFilter;
  }

  const [total, items] = await Promise.all([
    prisma.ticket.count({ where }),
    prisma.ticket.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        user: { select: { id: true, name: true } },
        template: { select: { id: true, title: true, slug: true } },
        _count: { select: { messages: true } },
      },
    }),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}
