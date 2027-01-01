import type { Request, Response } from "express";
import type { ValidatedRequest } from "../../middleware/validate.js";
import { sendSuccess } from "../../lib/response.js";
import {
  addTemplateVersion,
  applyAsSeller,
  attachTemplateMedia,
  computeSellerBalance,
  createSellerCoupon,
  createSellerTemplate,
  deleteSellerDraftTemplate,
  getMySellerApplication,
  getSellerOverview,
  getSellerProfileDetail,
  getSellerTemplateById,
  listSellerCoupons,
  listSellerFulfillments,
  listSellerLedger,
  listSellerPayouts,
  listSellerReviews,
  listSellerSales,
  listSellerTemplates,
  listSellerTickets,
  markFulfillmentDelivered,
  presignSellerUpload,
  removeTemplateMedia,
  replyToSellerReview,
  requestSellerPayout,
  submitTemplateForReview,
  unpublishSellerTemplate,
  updateSellerCoupon,
  updateSellerProfileDetail,
  updateSellerTemplate,
} from "./seller.service.js";

export async function getSellerApplicationHandler(req: Request, res: Response): Promise<void> {
  const application = await getMySellerApplication(req.user!.id);
  sendSuccess(res, application);
}

export async function postSellerApplicationHandler(req: Request, res: Response): Promise<void> {
  const { validatedBody } = req as ValidatedRequest<{
    handle: string;
    displayName: string;
    bio: string;
    website?: string;
    portfolioUrl: string;
    acceptAgreement: true;
  }>;
  const application = await applyAsSeller(req.user!, validatedBody);
  sendSuccess(res, application, 201);
}

export async function getSellerProfileHandler(req: Request, res: Response): Promise<void> {
  const profile = await getSellerProfileDetail(req.sellerProfile!.id);
  sendSuccess(res, profile);
}

export async function patchSellerProfileHandler(req: Request, res: Response): Promise<void> {
  const { validatedBody } = req as ValidatedRequest<Record<string, unknown>>;
  const updated = await updateSellerProfileDetail(req.sellerProfile!.id, validatedBody);
  sendSuccess(res, updated);
}

export async function getSellerOverviewHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { range: "7d" | "30d" | "90d" | "1y" }
  >;
  const overview = await getSellerOverview(req.sellerProfile!.id, validatedQuery.range);
  sendSuccess(res, overview);
}

export async function getSellerTemplatesHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; status?: string; q?: string; sort?: string }
  >;
  const result = await listSellerTemplates(req.sellerProfile!.id, validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function postSellerTemplateHandler(req: Request, res: Response): Promise<void> {
  const { validatedBody } = req as ValidatedRequest<
    Parameters<typeof createSellerTemplate>[1]
  >;
  const created = await createSellerTemplate(req.sellerProfile!.id, validatedBody);
  sendSuccess(res, created, 201);
}

export async function getSellerTemplateByIdHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const template = await getSellerTemplateById(req.sellerProfile!.id, validatedParams.id);
  sendSuccess(res, template);
}

export async function patchSellerTemplateHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    Record<string, unknown> & { changelog?: string },
    unknown,
    { id: string }
  >;
  const result = await updateSellerTemplate(
    req.sellerProfile!.id,
    validatedParams.id,
    validatedBody
  );
  sendSuccess(res, result);
}

export async function deleteSellerTemplateHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const result = await deleteSellerDraftTemplate(req.sellerProfile!.id, validatedParams.id);
  sendSuccess(res, result);
}

export async function presignUploadHandler(req: Request, res: Response): Promise<void> {
  const { validatedBody } = req as ValidatedRequest<{
    kind: "image" | "zip";
    fileName: string;
    mime: string;
    size: number;
  }>;
  const presigned = await presignSellerUpload(req.sellerProfile!.id, validatedBody);
  sendSuccess(res, presigned, 201);
}

export async function postTemplateMediaHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { key: string; alt?: string; sortOrder?: number },
    unknown,
    { id: string }
  >;
  const media = await attachTemplateMedia(
    req.sellerProfile!.id,
    validatedParams.id,
    validatedBody
  );
  sendSuccess(res, media, 201);
}

export async function deleteTemplateMediaHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<
    unknown,
    unknown,
    { id: string; mediaId: string }
  >;
  const result = await removeTemplateMedia(
    req.sellerProfile!.id,
    validatedParams.id,
    validatedParams.mediaId
  );
  sendSuccess(res, result);
}

export async function postTemplateVersionHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { version: string; fileKey?: string | null; changelog?: string },
    unknown,
    { id: string }
  >;
  const version = await addTemplateVersion(
    req.sellerProfile!.id,
    validatedParams.id,
    validatedBody
  );
  sendSuccess(res, version, 201);
}

export async function submitTemplateHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const updated = await submitTemplateForReview(req.sellerProfile!.id, validatedParams.id);
  sendSuccess(res, updated);
}

export async function unpublishTemplateHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const updated = await unpublishSellerTemplate(req.sellerProfile!.id, validatedParams.id);
  sendSuccess(res, updated);
}

export async function getSellerSalesHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; q?: string }
  >;
  const result = await listSellerSales(req.sellerProfile!.id, validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function getSellerFulfillmentsHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; status?: string }
  >;
  const result = await listSellerFulfillments(req.sellerProfile!.id, validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function deliverFulfillmentHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { note?: string },
    unknown,
    { id: string }
  >;
  const updated = await markFulfillmentDelivered(
    req.sellerProfile!.id,
    validatedParams.id,
    validatedBody.note
  );
  sendSuccess(res, updated);
}

export async function getSellerReviewsHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number }
  >;
  const result = await listSellerReviews(req.sellerProfile!.id, validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function replySellerReviewHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { reply: string },
    unknown,
    { id: string }
  >;
  const updated = await replyToSellerReview(
    req.sellerProfile!.id,
    validatedParams.id,
    validatedBody.reply
  );
  sendSuccess(res, updated);
}

export async function getSellerCouponsHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number }
  >;
  const result = await listSellerCoupons(req.sellerProfile!.id, validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function postSellerCouponHandler(req: Request, res: Response): Promise<void> {
  const { validatedBody } = req as ValidatedRequest<{
    code: string;
    type: "PERCENT" | "FIXED";
    value: number;
    maxUses?: number | null;
    expiresAt?: string | null;
    active: boolean;
  }>;
  const coupon = await createSellerCoupon(req.sellerProfile!.id, validatedBody);
  sendSuccess(res, coupon, 201);
}

export async function patchSellerCouponHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { active?: boolean; maxUses?: number | null; expiresAt?: string | null },
    unknown,
    { id: string }
  >;
  const coupon = await updateSellerCoupon(
    req.sellerProfile!.id,
    validatedParams.id,
    validatedBody
  );
  sendSuccess(res, coupon);
}

export async function getSellerBalanceHandler(req: Request, res: Response): Promise<void> {
  const balance = await computeSellerBalance(req.sellerProfile!.id);
  sendSuccess(res, balance);
}

export async function getSellerLedgerHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number }
  >;
  const result = await listSellerLedger(req.sellerProfile!.id, validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function getSellerPayoutsHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number }
  >;
  const result = await listSellerPayouts(req.sellerProfile!.id, validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function postSellerPayoutHandler(req: Request, res: Response): Promise<void> {
  const { validatedBody } = req as ValidatedRequest<{ amountCents: number }>;
  const payout = await requestSellerPayout(req.sellerProfile!.id, validatedBody.amountCents);
  sendSuccess(res, payout, 201);
}

export async function getSellerTicketsHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; status?: string }
  >;
  const result = await listSellerTickets(req.sellerProfile!.id, validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}
