import type { Request, Response } from "express";
import type { TemplateListQuery } from "@looksbay/shared";
import type { ValidatedRequest } from "../../middleware/validate.js";
import { sendSuccess } from "../../lib/response.js";
import {
  getPublicSellerByHandle,
  getPublicTemplateBySlug,
  incrementTemplateView,
  listPublicCategories,
  listPublicTemplates,
  listTemplateReviews,
} from "./catalog.service.js";

export async function getTemplatesHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<unknown, TemplateListQuery>;
  const result = await listPublicTemplates(validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function getTemplateBySlugHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { slug: string }>;
  const template = await getPublicTemplateBySlug(validatedParams.slug);
  sendSuccess(res, template);
}

export async function countTemplateViewHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams } = req as ValidatedRequest<unknown, unknown, { slug: string }>;
  const result = await incrementTemplateView(validatedParams.slug);
  sendSuccess(res, result);
}

export async function getTemplateReviewsHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number },
    { slug: string }
  >;
  const result = await listTemplateReviews(validatedParams.slug, validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function getCategoriesHandler(req: Request, res: Response): Promise<void> {
  const { validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number }
  >;
  const result = await listPublicCategories(validatedQuery);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function getSellerByHandleHandler(req: Request, res: Response): Promise<void> {
  const { validatedParams, validatedQuery } = req as ValidatedRequest<
    unknown,
    { page: number; pageSize: number },
    { handle: string }
  >;
  const result = await getPublicSellerByHandle(validatedParams.handle, validatedQuery);
  sendSuccess(res, result, 200, result.templates.meta);
}
