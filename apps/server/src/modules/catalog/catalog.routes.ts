import { Router } from "express";
import {
  handleParamSchema,
  paginationQuerySchema,
  sellerReviewsQuerySchema,
  slugParamSchema,
  templateListQuerySchema,
} from "@looksbay/shared";
import { viewCountLimiter } from "../../middleware/rate-limit.js";
import { validate } from "../../middleware/validate.js";
import {
  countTemplateViewHandler,
  getCategoriesHandler,
  getSellerByHandleHandler,
  getTemplateBySlugHandler,
  getTemplateReviewsHandler,
  getTemplatesHandler,
} from "./catalog.controller.js";

export const catalogRouter: Router = Router();

catalogRouter.get(
  "/templates",
  validate({ query: templateListQuerySchema }),
  getTemplatesHandler
);
catalogRouter.get(
  "/templates/:slug",
  validate({ params: slugParamSchema }),
  getTemplateBySlugHandler
);
catalogRouter.post(
  "/templates/:slug/view",
  viewCountLimiter,
  validate({ params: slugParamSchema }),
  countTemplateViewHandler
);
catalogRouter.get(
  "/templates/:slug/reviews",
  validate({ params: slugParamSchema, query: sellerReviewsQuerySchema }),
  getTemplateReviewsHandler
);
catalogRouter.get(
  "/categories",
  validate({ query: paginationQuerySchema }),
  getCategoriesHandler
);
catalogRouter.get(
  "/sellers/:handle",
  validate({ params: handleParamSchema, query: paginationQuerySchema }),
  getSellerByHandleHandler
);
