import type { Request, Response } from "express";
import type { ValidatedRequest } from "../../middleware/validate.js";
import { sendSuccess } from "../../lib/response.js";
import {
  approveAdminPayout,
  approveRefund,
  banUser,
  createAdminCategory,
  deleteAdminCategory,
  getAdminOrderById,
  getAdminOverview,
  getAdminSettings,
  getAdminTemplateById,
  listAdminAuditLogs,
  listAdminCategories,
  listAdminOrders,
  listAdminPayouts,
  listAdminRefunds,
  listAdminReviews,
  listAdminSellers,
  listAdminTemplates,
  listAdminTickets,
  listAdminUsers,
  markAdminPayoutPaid,
  moderateSeller,
  moderateTemplate,
  moderateTemplateVersion,
  rejectAdminPayout,
  rejectRefund,
  toggleFeatureTemplate,
  unbanUser,
  updateAdminCategory,
  updateAdminReviewVisibility,
  updateAdminSettings,
} from "./admin.service.js";

export async function getAdminOverviewHandler(_req: Request, res: Response): Promise<void> {
  const overview = await getAdminOverview();
  sendSuccess(res, overview);
}

export async function getAdminUsersHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; q?: string; role?: string; banned?: boolean }
  >;
  const result = await listAdminUsers(validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function banUserHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { reason: string; expiresAt?: string },
    unknown,
    { id: string }
  >;
  const user = await banUser(req.user!.id, validatedParams.id, validatedBody);
  sendSuccess(res, user);
}

export async function unbanUserHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const user = await unbanUser(req.user!.id, validatedParams.id);
  sendSuccess(res, user);
}

export async function getAdminSellersHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; status?: string; q?: string }
  >;
  const result = await listAdminSellers(validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function approveSellerHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const seller = await moderateSeller(req.user!.id, validatedParams.id, "APPROVED");
  sendSuccess(res, seller);
}

export async function rejectSellerHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { reason: string },
    unknown,
    { id: string }
  >;
  const seller = await moderateSeller(
    req.user!.id,
    validatedParams.id,
    "REJECTED",
    validatedBody.reason
  );
  sendSuccess(res, seller);
}

export async function suspendSellerHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { reason: string },
    unknown,
    { id: string }
  >;
  const seller = await moderateSeller(
    req.user!.id,
    validatedParams.id,
    "SUSPENDED",
    validatedBody.reason
  );
  sendSuccess(res, seller);
}

export async function getAdminTemplatesHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; status?: string; q?: string }
  >;
  const result = await listAdminTemplates(validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function getAdminTemplateByIdHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const template = await getAdminTemplateById(validatedParams.id);
  sendSuccess(res, template);
}

export async function approveTemplateHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const template = await moderateTemplate(req.user!.id, validatedParams.id, "PUBLISHED");
  sendSuccess(res, template);
}

export async function rejectTemplateHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { reason: string },
    unknown,
    { id: string }
  >;
  const template = await moderateTemplate(
    req.user!.id,
    validatedParams.id,
    "REJECTED",
    validatedBody.reason
  );
  sendSuccess(res, template);
}

export async function suspendTemplateHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { reason: string },
    unknown,
    { id: string }
  >;
  const template = await moderateTemplate(
    req.user!.id,
    validatedParams.id,
    "SUSPENDED",
    validatedBody.reason
  );
  sendSuccess(res, template);
}

export async function featureTemplateHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { isFeatured: boolean },
    unknown,
    { id: string }
  >;
  const template = await toggleFeatureTemplate(
    req.user!.id,
    validatedParams.id,
    validatedBody.isFeatured
  );
  sendSuccess(res, template);
}

export async function approveVersionHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const version = await moderateTemplateVersion(req.user!.id, validatedParams.id, "PUBLISHED");
  sendSuccess(res, version);
}

export async function rejectVersionHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const version = await moderateTemplateVersion(req.user!.id, validatedParams.id, "REJECTED");
  sendSuccess(res, version);
}

export async function getAdminCategoriesHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number }
  >;
  const result = await listAdminCategories(validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function postAdminCategoryHandler(req: Request, res: Response): Promise<void> {
  const { validatedBody } = req as ValidatedRequest<{
    name: string;
    slug: string;
    sortOrder: number;
  }>;
  const cat = await createAdminCategory(req.user!.id, validatedBody);
  sendSuccess(res, cat, 201);
}

export async function patchAdminCategoryHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { name?: string; slug?: string; sortOrder?: number },
    unknown,
    { id: string }
  >;
  const cat = await updateAdminCategory(req.user!.id, validatedParams.id, validatedBody);
  sendSuccess(res, cat);
}

export async function deleteAdminCategoryHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const result = await deleteAdminCategory(req.user!.id, validatedParams.id);
  sendSuccess(res, result);
}

export async function getAdminOrdersHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; status?: string; q?: string }
  >;
  const result = await listAdminOrders(validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function getAdminOrderByIdHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const order = await getAdminOrderById(validatedParams.id);
  sendSuccess(res, order);
}

export async function getAdminRefundsHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; status?: string }
  >;
  const result = await listAdminRefunds(validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function approveRefundHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { note?: string },
    unknown,
    { id: string }
  >;
  const refund = await approveRefund(req.user!.id, validatedParams.id, validatedBody.note);
  sendSuccess(res, refund);
}

export async function rejectRefundHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { reason: string },
    unknown,
    { id: string }
  >;
  const refund = await rejectRefund(req.user!.id, validatedParams.id, validatedBody.reason);
  sendSuccess(res, refund);
}

export async function getAdminPayoutsHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; status?: string }
  >;
  const result = await listAdminPayouts(validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function approvePayoutHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { id: string }>;
  const payout = await approveAdminPayout(req.user!.id, validatedParams.id);
  sendSuccess(res, payout);
}

export async function markPayoutPaidHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { reference: string; note?: string },
    unknown,
    { id: string }
  >;
  const payout = await markAdminPayoutPaid(req.user!.id, validatedParams.id, validatedBody);
  sendSuccess(res, payout);
}

export async function rejectPayoutHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { reason: string },
    unknown,
    { id: string }
  >;
  const payout = await rejectAdminPayout(
    req.user!.id,
    validatedParams.id,
    validatedBody.reason
  );
  sendSuccess(res, payout);
}

export async function getAdminReviewsHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; hidden?: boolean }
  >;
  const result = await listAdminReviews(validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function patchAdminReviewHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedBody } = req as ValidatedRequest<
    { hidden: boolean },
    unknown,
    { id: string }
  >;
  const review = await updateAdminReviewVisibility(
    req.user!.id,
    validatedParams.id,
    validatedBody.hidden
  );
  sendSuccess(res, review);
}

export async function getAdminTicketsHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; status?: string; q?: string }
  >;
  const result = await listAdminTickets(validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function getAdminSettingsHandler(_req: Request, res: Response): Promise<void> {
  const settings = await getAdminSettings();
  sendSuccess(res, settings);
}

export async function patchAdminSettingsHandler(req: Request, res: Response): Promise<void> {
  const { validatedBody } = req as ValidatedRequest<{
    commissionBps?: number;
    holdDays?: number;
    minPayoutCents?: number;
  }>;
  const settings = await updateAdminSettings(req.user!.id, validatedBody);
  sendSuccess(res, settings);
}

export async function getAdminAuditLogsHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number; entity?: string; action?: string }
  >;
  const result = await listAdminAuditLogs(validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}
