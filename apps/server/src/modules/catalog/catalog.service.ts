import { prisma, Prisma } from "@looksbay/db";
import { parseSortParam, type TemplateListQuery } from "@looksbay/shared";
import { AppError } from "../../lib/errors.js";
import { buildPaginationMeta } from "../../lib/response.js";
import { getPublicAssetUrl } from "../../providers/storage.provider.js";

const TEMPLATE_SORT_FIELDS = [
  "createdAt",
  "priceCents",
  "salesCount",
  "ratingAvg",
  "viewCount",
] as const;

function mapTemplateCard(template: {
  id: string;
  slug: string;
  title: string;
  summary: string;
  platform: string;
  deliveryType: string;
  priceCents: number;
  compareAtCents: number | null;
  demoUrl: string | null;
  tags: string[];
  isFeatured: boolean;
  salesCount: number;
  ratingAvg: number;
  ratingCount: number;
  publishedAt: Date | null;
  createdAt: Date;
  category: { id: string; name: string; slug: string };
  seller: { id: string; handle: string; displayName: string };
  media: { id: string; key: string; alt: string | null; sortOrder: number }[];
}) {
  return {
    id: template.id,
    slug: template.slug,
    title: template.title,
    summary: template.summary,
    platform: template.platform,
    deliveryType: template.deliveryType,
    priceCents: template.priceCents,
    compareAtCents: template.compareAtCents,
    demoUrl: template.demoUrl,
    tags: template.tags,
    isFeatured: template.isFeatured,
    salesCount: template.salesCount,
    ratingAvg: template.ratingAvg,
    ratingCount: template.ratingCount,
    publishedAt: template.publishedAt,
    createdAt: template.createdAt,
    category: template.category,
    seller: template.seller,
    media: template.media.map((m) => ({
      id: m.id,
      url: getPublicAssetUrl(m.key),
      alt: m.alt,
      sortOrder: m.sortOrder,
    })),
  };
}

export async function listPublicTemplates(query: TemplateListQuery) {
  const { page, pageSize, q, category, platform, minPrice, maxPrice, featured, sort } = query;

  const where: Prisma.TemplateWhereInput = {
    status: "PUBLISHED",
    seller: { status: "APPROVED" },
  };

  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { summary: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { tags: { has: q } },
    ];
  }

  if (category) {
    where.category = {
      OR: [{ slug: category }, { id: category }],
    };
  }

  if (platform) {
    where.platform = platform;
  }

  if (typeof featured === "boolean") {
    where.isFeatured = featured;
  }

  if (typeof minPrice === "number" || typeof maxPrice === "number") {
    where.priceCents = {};
    if (typeof minPrice === "number") where.priceCents.gte = minPrice;
    if (typeof maxPrice === "number") where.priceCents.lte = maxPrice;
  }

  const { field, direction } = parseSortParam(sort, TEMPLATE_SORT_FIELDS, "createdAt", "desc");
  const orderBy: Prisma.TemplateOrderByWithRelationInput = { [field]: direction };

  const [total, rows] = await Promise.all([
    prisma.template.count({ where }),
    prisma.template.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        seller: { select: { id: true, handle: true, displayName: true } },
        media: { orderBy: { sortOrder: "asc" } },
      },
    }),
  ]);

  return {
    items: rows.map(mapTemplateCard),
    meta: buildPaginationMeta(page, pageSize, total),
  };
}

export async function getPublicTemplateBySlug(slug: string) {
  const template = await prisma.template.findFirst({
    where: {
      slug,
      status: "PUBLISHED",
      seller: { status: "APPROVED" },
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      seller: {
        select: {
          id: true,
          handle: true,
          displayName: true,
          bio: true,
          website: true,
          user: { select: { image: true } },
        },
      },
      media: { orderBy: { sortOrder: "asc" } },
      versions: {
        where: { status: "PUBLISHED" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          id: true,
          version: true,
          fileSize: true,
          changelog: true,
          createdAt: true,
        },
      },
    },
  });

  if (!template) {
    throw AppError.notFound("Template not found");
  }

  return {
    ...mapTemplateCard(template),
    description: template.description,
    features: template.features,
    viewCount: template.viewCount,
    seller: {
      id: template.seller.id,
      handle: template.seller.handle,
      displayName: template.seller.displayName,
      bio: template.seller.bio,
      website: template.seller.website,
      avatarUrl: template.seller.user.image,
    },
    latestVersion: template.versions[0] ?? null,
  };
}

export async function incrementTemplateView(slug: string) {
  const template = await prisma.template.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!template) {
    throw AppError.notFound("Template not found");
  }

  const updated = await prisma.template.update({
    where: { id: template.id },
    data: { viewCount: { increment: 1 } },
    select: { viewCount: true },
  });
  return updated;
}

export async function listTemplateReviews(
  slug: string,
  query: { page: number; pageSize: number }
) {
  const template = await prisma.template.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!template) {
    throw AppError.notFound("Template not found");
  }

  const where: Prisma.ReviewWhereInput = {
    templateId: template.id,
    hidden: false,
  };

  const [total, reviews] = await Promise.all([
    prisma.review.count({ where }),
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        user: { select: { id: true, name: true, image: true } },
      },
    }),
  ]);

  return {
    items: reviews,
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function listPublicCategories(query: { page: number; pageSize: number }) {
  const [total, categories] = await Promise.all([
    prisma.category.count(),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        _count: {
          select: {
            templates: { where: { status: "PUBLISHED" } },
          },
        },
      },
    }),
  ]);

  return {
    items: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      sortOrder: c.sortOrder,
      publishedCount: c._count.templates,
    })),
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function getPublicSellerByHandle(
  handle: string,
  query: { page: number; pageSize: number }
) {
  const seller = await prisma.sellerProfile.findFirst({
    where: { handle, status: "APPROVED" },
    select: {
      id: true,
      handle: true,
      displayName: true,
      bio: true,
      website: true,
      portfolioUrl: true,
      createdAt: true,
      user: { select: { image: true } },
    },
  });

  if (!seller) {
    throw AppError.notFound("Seller not found");
  }

  const where: Prisma.TemplateWhereInput = {
    sellerId: seller.id,
    status: "PUBLISHED",
  };

  const [total, templates, statsAgg] = await Promise.all([
    prisma.template.count({ where }),
    prisma.template.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        seller: { select: { id: true, handle: true, displayName: true } },
        media: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.template.aggregate({
      where,
      _avg: { ratingAvg: true },
      _sum: { salesCount: true },
    }),
  ]);

  return {
    seller: {
      id: seller.id,
      handle: seller.handle,
      displayName: seller.displayName,
      bio: seller.bio,
      website: seller.website,
      portfolioUrl: seller.portfolioUrl,
      avatarUrl: seller.user.image,
      createdAt: seller.createdAt,
      avgRating: Number((statsAgg._avg.ratingAvg ?? 0).toFixed(2)),
      totalSales: statsAgg._sum.salesCount ?? 0,
    },
    templates: {
      items: templates.map(mapTemplateCard),
      meta: buildPaginationMeta(query.page, query.pageSize, total),
    },
  };
}
