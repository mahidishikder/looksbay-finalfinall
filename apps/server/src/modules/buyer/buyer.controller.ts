import type { Request, Response } from "express";
import type { ValidatedRequest } from "../../middleware/validate.js";
import { sendSuccess } from "../../lib/response.js";
import { createCheckoutSession, getCheckoutQuote } from "../commerce/checkout.service.js";
import {
  addTicketMessage,
  addToWishlist,
  createTicket,
  deleteMyReview,
  generateMyOrderInvoice,
  getBuyerOverview,
  getLicenseDownloadUrl,
  getMyOrderById,
  getMyProfile,
  getTicketDetail,
  listMyLicenses,
  listMyOrders,
  listMyReviews,
  listMyTickets,
  listMyWishlist,
  removeFromWishlist,
  requestOrderRefund,
  submitTransferBuyerEmail,
  updateMyProfile,
  updateTicketStatus,
  upsertMyReview,
} from "./buyer.service.js";

export async function getMeHandler(req: Request, res: Response): Promise<void> {
  const profile = await getMyProfile(req.user!.id);
  sendSuccess(res, profile);
}

export async function patchMeHandler(req: Request, res: Response): Promise<void> {
  const { validatedBody } = req as ValidatedRequest<{ name?: string; image?: string | null }>;
  const updated = await updateMyProfile(req.user!.id, validatedBody);
  sendSuccess(res, updated);
}

export async function getOverviewHandler(req: Request, res: Response): Promise<void> {
  const overview = await getBuyerOverview(req.user!.id);
  sendSuccess(res, overview);
}

export async function checkoutQuoteHandler(req: Request, res: Response): Promise<void> {
  const { validatedBody } = req as ValidatedRequest<{
    templateId: string;
    couponCode?: string;
  }>;
  const quote = await getCheckoutQuote(req.user!.id, validatedBody);
  sendSuccess(res, quote);
}

export async function createCheckoutHandler(req: Request, res: Response): Promise<void> {
  const { validatedBody } = req as ValidatedRequest<{
    templateId: string;
    couponCode?: string;
    acceptTerms: true;
  }>;
  const session = await createCheckoutSession(req.user!, validatedBody);
  sendSuccess(res, session, 201);
}

export async function getOrdersHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; status?: string; sort?: string; q?: string }
  >;
  const result = await listMyOrders(req.user!.id, validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function getOrderByIdHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const order = await getMyOrderById(req.user!.id, validatedParams.id);
  sendSuccess(res, order);
}

export async function getOrderInvoiceHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const { filename, buffer } = await generateMyOrderInvoice(req.user!.id, validatedParams.id);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send(buffer);
}

export async function getLicensesHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; q?: string }
  >;
  const result = await listMyLicenses(req.user!.id, validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function downloadLicenseHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const download = await getLicenseDownloadUrl(req.user!.id, validatedParams.id);
  sendSuccess(res, download);
}

export async function patchFulfillmentHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { buyerEmail: string },
    unknown,
    { id: string }
  >;
  const updated = await submitTransferBuyerEmail(
    req.user!.id,
    validatedParams.id,
    validatedBody.buyerEmail
  );
  sendSuccess(res, updated);
}

export async function requestRefundHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { reason: string },
    unknown,
    { id: string }
  >;
  const refund = await requestOrderRefund(
    req.user!.id,
    validatedParams.id,
    validatedBody.reason
  );
  sendSuccess(res, refund, 201);
}

export async function getWishlistHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number }
  >;
  const result = await listMyWishlist(req.user!.id, validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function putWishlistHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<
    unknown,
    unknown,
    { templateId: string }
  >;
  const item = await addToWishlist(req.user!.id, validatedParams.templateId);
  sendSuccess(res, item);
}

export async function deleteWishlistHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<
    unknown,
    unknown,
    { templateId: string }
  >;
  const result = await removeFromWishlist(req.user!.id, validatedParams.templateId);
  sendSuccess(res, result);
}

export async function getMyReviewsHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number }
  >;
  const result = await listMyReviews(req.user!.id, validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function putReviewHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { rating: number; comment: string },
    unknown,
    { templateId: string }
  >;
  const review = await upsertMyReview(
    req.user!.id,
    validatedParams.templateId,
    validatedBody
  );
  sendSuccess(res, review);
}

export async function deleteReviewHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<
    unknown,
    unknown,
    { templateId: string }
  >;
  const result = await deleteMyReview(req.user!.id, validatedParams.templateId);
  sendSuccess(res, result);
}

export async function getTicketsHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; status?: string; q?: string }
  >;
  const result = await listMyTickets(req.user!.id, validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function createTicketHandler(req: Request, res: Response): Promise<void> {
  const { validatedBody } = req as ValidatedRequest<{
    subject: string;
    body: string;
    templateId?: string;
  }>;
  const ticket = await createTicket(req.user!.id, validatedBody);
  sendSuccess(res, ticket, 201);
}

export async function getTicketDetailHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const ticket = await getTicketDetail(req.user!, validatedParams.id);
  sendSuccess(res, ticket);
}

export async function addTicketMessageHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { body: string },
    unknown,
    { id: string }
  >;
  const msg = await addTicketMessage(req.user!, validatedParams.id, validatedBody.body);
  sendSuccess(res, msg, 201);
}

export async function patchTicketHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { status: "OPEN" | "ANSWERED" | "CLOSED" },
    unknown,
    { id: string }
  >;
  const updated = await updateTicketStatus(req.user!, validatedParams.id, validatedBody.status);
  sendSuccess(res, updated);
}
