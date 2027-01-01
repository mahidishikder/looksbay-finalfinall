import { prisma, Prisma } from "@looksbay/db";
import { parseSortParam } from "@looksbay/shared";
import { AppError } from "../../lib/errors.js";
import { renderInvoicePdfBuffer } from "../../lib/invoice.js";
import { buildPaginationMeta } from "../../lib/response.js";
import {
  createSignedDownloadUrl,
  getPublicAssetUrl,
} from "../../providers/storage.provider.js";

export async function getMyProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      image: true,
      role: true,
      createdAt: true,
      sellerProfile: {
        select: {
          id: true,
          handle: true,
          displayName: true,
          status: true,
          rejectionReason: true,
        },
      },
    },
  });
  if (!user) throw AppError.notFound("User not found");
  return user;
}

export async function updateMyProfile(
  userId: string,
  input: { name?: string; image?: string | null }
) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.image !== undefined ? { image: input.image } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      image: true,
      role: true,
    },
  });
}

export async function getBuyerOverview(userId: string) {
  const [spentAgg, ordersCount, licensesCount, pendingTransfersCount, recentOrders] =
    await Promise.all([
      prisma.order.aggregate({
        where: { buyerId: userId, status: "PAID" },
        _sum: { totalCents: true },
      }),
      prisma.order.count({ where: { buyerId: userId } }),
      prisma.license.count({ where: { userId, revokedAt: null } }),
      prisma.fulfillment.count({
        where: {
          order: { buyerId: userId, status: "PAID" },
          status: { in: ["AWAITING_BUYER", "AWAITING_SELLER"] },
        },
      }),
      prisma.order.findMany({
        where: { buyerId: userId },
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          template: {
            select: {
              id: true,
              title: true,
              slug: true,
              deliveryType: true,
              media: { orderBy: { sortOrder: "asc" }, take: 1 },
            },
          },
          fulfillment: true,
        },
      }),
    ]);

  return {
    totalSpentCents: spentAgg._sum.totalCents ?? 0,
    ordersCount,
    templatesOwnedCount: licensesCount,
    pendingTransfersCount,
    recentOrders: recentOrders.map((o) => ({
      ...o,
      template: {
        ...o.template,
        thumbnailUrl: o.template.media[0]
          ? getPublicAssetUrl(o.template.media[0].key)
          : null,
      },
    })),
  };
}

const ORDER_SORT_FIELDS = ["createdAt", "totalCents", "status"] as const;

export async function listMyOrders(
  userId: string,
  query: { page: number; pageSize: number; status?: string; sort?: string; q?: string }
) {
  const where: Prisma.OrderWhereInput = { buyerId: userId };
  if (query.status) {
    where.status = query.status as Prisma.EnumOrderStatusFilter;
  }
  if (query.q) {
    where.OR = [
      { number: { contains: query.q, mode: "insensitive" } },
      { template: { title: { contains: query.q, mode: "insensitive" } } },
    ];
  }

  const { field, direction } = parseSortParam(query.sort, ORDER_SORT_FIELDS, "createdAt", "desc");

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { [field]: direction },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        template: {
          select: {
            id: true,
            title: true,
            slug: true,
            deliveryType: true,
            platform: true,
            media: { orderBy: { sortOrder: "asc" }, take: 1 },
          },
        },
        license: { select: { id: true, key: true, revokedAt: true } },
        fulfillment: true,
        refund: true,
      },
    }),
  ]);

  return {
    items: orders.map((o) => ({
      ...o,
      template: {
        ...o.template,
        thumbnailUrl: o.template.media[0]
          ? getPublicAssetUrl(o.template.media[0].key)
          : null,
      },
    })),
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function getMyOrderById(userId: string, orderId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, buyerId: userId },
    include: {
      template: {
        include: {
          seller: { select: { id: true, handle: true, displayName: true } },
          media: { orderBy: { sortOrder: "asc" }, take: 1 },
        },
      },
      license: true,
      fulfillment: true,
      refund: true,
      coupon: { select: { code: true, type: true, value: true } },
    },
  });

  if (!order) {
    throw AppError.notFound("Order not found");
  }

  return {
    ...order,
    template: {
      ...order.template,
      thumbnailUrl: order.template.media[0]
        ? getPublicAssetUrl(order.template.media[0].key)
        : null,
    },
  };
}

export async function generateMyOrderInvoice(userId: string, orderId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, buyerId: userId },
    include: {
      buyer: { select: { name: true, email: true } },
      template: {
        include: { seller: { select: { displayName: true } } },
      },
      license: { select: { key: true } },
    },
  });

  if (!order) {
    throw AppError.notFound("Order not found");
  }

  if (order.status !== "PAID" && order.status !== "REFUNDED") {
    throw AppError.invalidState("Invoice is available only for paid orders");
  }

  const buffer = await renderInvoicePdfBuffer({
    orderNumber: order.number,
    paidAt: order.paidAt,
    createdAt: order.createdAt,
    buyerName: order.buyer.name,
    buyerEmail: order.buyer.email,
    templateTitle: order.template.title,
    sellerName: order.template.seller.displayName,
    licenseKey: order.license?.key ?? null,
    priceCents: order.priceCents,
    discountCents: order.discountCents,
    totalCents: order.totalCents,
    status: order.status,
  });

  return {
    filename: `looksbay-invoice-${order.number}.pdf`,
    buffer,
  };
}

export async function listMyLicenses(
  userId: string,
  query: { page: number; pageSize: number; q?: string }
) {
  const where: Prisma.LicenseWhereInput = { userId };
  if (query.q) {
    where.template = {
      title: { contains: query.q, mode: "insensitive" },
    };
  }

  const [total, licenses] = await Promise.all([
    prisma.license.count({ where }),
    prisma.license.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        order: {
          select: {
            id: true,
            number: true,
            status: true,
            totalCents: true,
            paidAt: true,
            fulfillment: true,
          },
        },
        template: {
          select: {
            id: true,
            title: true,
            slug: true,
            platform: true,
            deliveryType: true,
            seller: { select: { handle: true, displayName: true } },
            media: { orderBy: { sortOrder: "asc" }, take: 1 },
          },
        },
      },
    }),
  ]);

  return {
    items: licenses.map((l) => ({
      ...l,
      template: {
        ...l.template,
        thumbnailUrl: l.template.media[0]
          ? getPublicAssetUrl(l.template.media[0].key)
          : null,
      },
    })),
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function getLicenseDownloadUrl(userId: string, licenseId: string) {
  const license = await prisma.license.findFirst({
    where: { id: licenseId, userId },
    include: {
      template: {
        include: {
          versions: {
            where: { status: "PUBLISHED", fileKey: { not: null } },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
    },
  });

  if (!license) {
    throw AppError.notFound("License not found");
  }

  if (license.revokedAt) {
    throw AppError.forbidden("This license has been revoked");
  }

  if (license.template.deliveryType !== "DOWNLOAD") {
    throw AppError.invalidState("This template uses hosted platform transfer instead of ZIP download");
  }

  const version = license.template.versions[0];
  if (!version?.fileKey) {
    throw AppError.notFound("No downloadable archive published for this template");
  }

  const url = await createSignedDownloadUrl(version.fileKey);
  return {
    url,
    version: version.version,
    expiresInSeconds: 300,
  };
}

export async function submitTransferBuyerEmail(
  userId: string,
  fulfillmentId: string,
  buyerEmail: string
) {
  const fulfillment = await prisma.fulfillment.findFirst({
    where: {
      id: fulfillmentId,
      order: { buyerId: userId, status: "PAID" },
    },
    include: {
      order: { include: { template: true } },
    },
  });

  if (!fulfillment) {
    throw AppError.notFound("Fulfillment record not found");
  }

  if (fulfillment.status === "DELIVERED") {
    throw AppError.invalidState("Transfer has already been delivered");
  }

  return prisma.fulfillment.update({
    where: { id: fulfillment.id },
    data: {
      buyerEmail,
      status: "AWAITING_SELLER",
    },
  });
}

export async function requestOrderRefund(
  userId: string,
  orderId: string,
  reason: string
) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, buyerId: userId },
    include: { refund: true },
  });

  if (!order) {
    throw AppError.notFound("Order not found");
  }

  if (order.status !== "PAID") {
    throw AppError.invalidState("Only paid orders can be refunded");
  }

  if (order.refund) {
    throw AppError.conflict("A refund request already exists for this order");
  }

  return prisma.refundRequest.create({
    data: {
      orderId: order.id,
      reason,
      status: "REQUESTED",
    },
  });
}

export async function listMyWishlist(
  userId: string,
  query: { page: number; pageSize: number }
) {
  const where: Prisma.WishlistItemWhereInput = { userId };

  const [total, rows] = await Promise.all([
    prisma.wishlistItem.count({ where }),
    prisma.wishlistItem.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        template: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
            seller: { select: { id: true, handle: true, displayName: true } },
            media: { orderBy: { sortOrder: "asc" }, take: 1 },
          },
        },
      },
    }),
  ]);

  return {
    items: rows.map((w) => ({
      createdAt: w.createdAt,
      template: {
        ...w.template,
        thumbnailUrl: w.template.media[0]
          ? getPublicAssetUrl(w.template.media[0].key)
          : null,
      },
    })),
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function addToWishlist(userId: string, templateId: string) {
  const template = await prisma.template.findFirst({
    where: { id: templateId, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!template) {
    throw AppError.notFound("Template not found");
  }

  return prisma.wishlistItem.upsert({
    where: { userId_templateId: { userId, templateId } },
    update: {},
    create: { userId, templateId },
  });
}

export async function removeFromWishlist(userId: string, templateId: string) {
  await prisma.wishlistItem.deleteMany({
    where: { userId, templateId },
  });
  return { removed: true };
}

async function recalculateTemplateRating(
  tx: Prisma.TransactionClient,
  templateId: string
): Promise<void> {
  const agg = await tx.review.aggregate({
    where: { templateId, hidden: false },
    _avg: { rating: true },
    _count: { rating: true },
  });

  await tx.template.update({
    where: { id: templateId },
    data: {
      ratingAvg: Number((agg._avg.rating ?? 0).toFixed(2)),
      ratingCount: agg._count.rating,
    },
  });
}

export async function listMyReviews(
  userId: string,
  query: { page: number; pageSize: number }
) {
  const where: Prisma.ReviewWhereInput = { userId };
  const [total, items] = await Promise.all([
    prisma.review.count({ where }),
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        template: { select: { id: true, title: true, slug: true } },
      },
    }),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function upsertMyReview(
  userId: string,
  templateId: string,
  input: { rating: number; comment: string }
) {
  const license = await prisma.license.findFirst({
    where: { userId, templateId, revokedAt: null },
  });

  if (!license) {
    throw AppError.forbidden("You must hold an active license for this template to leave a review");
  }

  return prisma.$transaction(async (tx) => {
    const review = await tx.review.upsert({
      where: { templateId_userId: { templateId, userId } },
      update: { rating: input.rating, comment: input.comment },
      create: {
        templateId,
        userId,
        rating: input.rating,
        comment: input.comment,
      },
    });

    await recalculateTemplateRating(tx, templateId);
    return review;
  });
}

export async function deleteMyReview(userId: string, templateId: string) {
  return prisma.$transaction(async (tx) => {
    const deleted = await tx.review.deleteMany({
      where: { userId, templateId },
    });
    if (deleted.count === 0) {
      throw AppError.notFound("Review not found");
    }
    await recalculateTemplateRating(tx, templateId);
    return { deleted: true };
  });
}

export async function listMyTickets(
  userId: string,
  query: { page: number; pageSize: number; status?: string; q?: string }
) {
  const where: Prisma.TicketWhereInput = { userId };
  if (query.status) {
    where.status = query.status as Prisma.EnumTicketStatusFilter;
  }
  if (query.q) {
    where.subject = { contains: query.q, mode: "insensitive" };
  }

  const [total, items] = await Promise.all([
    prisma.ticket.count({ where }),
    prisma.ticket.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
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

export async function createTicket(
  userId: string,
  input: { subject: string; body: string; templateId?: string }
) {
  if (input.templateId) {
    const exists = await prisma.template.findUnique({
      where: { id: input.templateId },
      select: { id: true },
    });
    if (!exists) {
      throw AppError.notFound("Referenced template not found");
    }
  }

  return prisma.ticket.create({
    data: {
      userId,
      templateId: input.templateId ?? null,
      subject: input.subject,
      status: "OPEN",
      messages: {
        create: {
          authorId: userId,
          body: input.body,
        },
      },
    },
    include: {
      template: { select: { id: true, title: true, slug: true } },
      messages: {
        include: { author: { select: { id: true, name: true, role: true, image: true } } },
      },
    },
  });
}

async function findAccessibleTicket(
  actor: { id: string; role: string },
  ticketId: string
) {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: {
      user: { select: { id: true, name: true, email: true } },
      template: {
        select: {
          id: true,
          title: true,
          slug: true,
          seller: { select: { id: true, userId: true, displayName: true } },
        },
      },
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { id: true, name: true, role: true, image: true } },
        },
      },
    },
  });

  if (!ticket) {
    throw AppError.notFound("Ticket not found");
  }

  const isOwner = ticket.userId === actor.id;
  const isRelatedSeller = ticket.template?.seller.userId === actor.id;
  const isAdmin = actor.role === "ADMIN";

  if (!isOwner && !isRelatedSeller && !isAdmin) {
    throw AppError.notFound("Ticket not found");
  }

  return { ticket, isOwner, isRelatedSeller, isAdmin };
}

export async function getTicketDetail(
  actor: { id: string; role: string },
  ticketId: string
) {
  const { ticket } = await findAccessibleTicket(actor, ticketId);
  return ticket;
}

export async function addTicketMessage(
  actor: { id: string; role: string },
  ticketId: string,
  body: string
) {
  const { ticket, isOwner } = await findAccessibleTicket(actor, ticketId);
  if (ticket.status === "CLOSED") {
    throw AppError.invalidState("Cannot reply to a closed ticket");
  }

  const nextStatus = isOwner ? "OPEN" : "ANSWERED";

  return prisma.$transaction(async (tx) => {
    const message = await tx.ticketMessage.create({
      data: {
        ticketId: ticket.id,
        authorId: actor.id,
        body,
      },
      include: {
        author: { select: { id: true, name: true, role: true, image: true } },
      },
    });

    await tx.ticket.update({
      where: { id: ticket.id },
      data: { status: nextStatus },
    });

    return message;
  });
}

export async function updateTicketStatus(
  actor: { id: string; role: string },
  ticketId: string,
  status: "OPEN" | "ANSWERED" | "CLOSED"
) {
  const { ticket } = await findAccessibleTicket(actor, ticketId);

  return prisma.ticket.update({
    where: { id: ticket.id },
    data: { status },
  });
}
