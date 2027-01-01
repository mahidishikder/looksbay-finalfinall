import { Router } from "express";
import {
  addTemplateMediaSchema,
  createCouponSchema,
  createTemplateSchema,
  createTemplateVersionSchema,
  deliverFulfillmentSchema,
  idParamSchema,
  mediaIdParamSchema,
  paginationQuerySchema,
  presignUploadSchema,
  replyReviewSchema,
  requestPayoutSchema,
  sellerApplicationSchema,
  sellerFulfillmentsQuerySchema,
  sellerOverviewQuerySchema,
  sellerTemplatesQuerySchema,
  ticketsQuerySchema,
  updateCouponSchema,
  updateSellerProfileSchema,
  updateTemplateSchema,
} from "@looksbay/shared";
import { requireActiveSeller, requireAuth, requireRole } from "../../middleware/auth.js";
import { uploadLimiter } from "../../middleware/rate-limit.js";
import { validate } from "../../middleware/validate.js";
import {
  deleteSellerTemplateHandler,
  deleteTemplateMediaHandler,
  deliverFulfillmentHandler,
  getSellerApplicationHandler,
  getSellerBalanceHandler,
  getSellerCouponsHandler,
  getSellerFulfillmentsHandler,
  getSellerLedgerHandler,
  getSellerOverviewHandler,
  getSellerPayoutsHandler,
  getSellerProfileHandler,
  getSellerReviewsHandler,
  getSellerSalesHandler,
  getSellerTemplateByIdHandler,
  getSellerTemplatesHandler,
  getSellerTicketsHandler,
  postSellerApplicationHandler,
  postSellerCouponHandler,
  postSellerPayoutHandler,
  postSellerTemplateHandler,
  postTemplateMediaHandler,
  postTemplateVersionHandler,
  presignUploadHandler,
  replySellerReviewHandler,
  submitTemplateHandler,
  unpublishTemplateHandler,
  patchSellerCouponHandler,
  patchSellerProfileHandler,
  patchSellerTemplateHandler,
} from "./seller.controller.js";

export const sellerRouter: Router = Router();

sellerRouter.use(requireAuth);

// Application routes open to any authenticated USER
sellerRouter.get("/application", getSellerApplicationHandler);
sellerRouter.post(
  "/application",
  validate({ body: sellerApplicationSchema }),
  postSellerApplicationHandler
);

// Active seller routes
sellerRouter.use(requireRole("SELLER", "ADMIN"), requireActiveSeller);

sellerRouter.get("/profile", getSellerProfileHandler);
sellerRouter.patch(
  "/profile",
  validate({ body: updateSellerProfileSchema }),
  patchSellerProfileHandler
);

sellerRouter.get(
  "/overview",
  validate({ query: sellerOverviewQuerySchema }),
  getSellerOverviewHandler
);

sellerRouter.get(
  "/templates",
  validate({ query: sellerTemplatesQuerySchema }),
  getSellerTemplatesHandler
);
sellerRouter.post(
  "/templates",
  validate({ body: createTemplateSchema }),
  postSellerTemplateHandler
);
sellerRouter.get(
  "/templates/:id",
  validate({ params: idParamSchema }),
  getSellerTemplateByIdHandler
);
sellerRouter.patch(
  "/templates/:id",
  validate({ params: idParamSchema, body: updateTemplateSchema }),
  patchSellerTemplateHandler
);
sellerRouter.delete(
  "/templates/:id",
  validate({ params: idParamSchema }),
  deleteSellerTemplateHandler
);

sellerRouter.post(
  "/uploads/presign",
  uploadLimiter,
  validate({ body: presignUploadSchema }),
  presignUploadHandler
);

sellerRouter.post(
  "/templates/:id/media",
  validate({ params: idParamSchema, body: addTemplateMediaSchema }),
  postTemplateMediaHandler
);
sellerRouter.delete(
  "/templates/:id/media/:mediaId",
  validate({ params: mediaIdParamSchema }),
  deleteTemplateMediaHandler
);

sellerRouter.post(
  "/templates/:id/versions",
  validate({ params: idParamSchema, body: createTemplateVersionSchema }),
  postTemplateVersionHandler
);
sellerRouter.post(
  "/templates/:id/submit",
  validate({ params: idParamSchema }),
  submitTemplateHandler
);
sellerRouter.post(
  "/templates/:id/unpublish",
  validate({ params: idParamSchema }),
  unpublishTemplateHandler
);

sellerRouter.get(
  "/sales",
  validate({ query: paginationQuerySchema }),
  getSellerSalesHandler
);
sellerRouter.get(
  "/fulfillments",
  validate({ query: sellerFulfillmentsQuerySchema }),
  getSellerFulfillmentsHandler
);
sellerRouter.post(
  "/fulfillments/:id/deliver",
  validate({ params: idParamSchema, body: deliverFulfillmentSchema }),
  deliverFulfillmentHandler
);

sellerRouter.get(
  "/reviews",
  validate({ query: paginationQuerySchema }),
  getSellerReviewsHandler
);
sellerRouter.post(
  "/reviews/:id/reply",
  validate({ params: idParamSchema, body: replyReviewSchema }),
  replySellerReviewHandler
);

sellerRouter.get(
  "/coupons",
  validate({ query: paginationQuerySchema }),
  getSellerCouponsHandler
);
sellerRouter.post(
  "/coupons",
  validate({ body: createCouponSchema }),
  postSellerCouponHandler
);
sellerRouter.patch(
  "/coupons/:id",
  validate({ params: idParamSchema, body: updateCouponSchema }),
  patchSellerCouponHandler
);

sellerRouter.get("/balance", getSellerBalanceHandler);
sellerRouter.get(
  "/ledger",
  validate({ query: paginationQuerySchema }),
  getSellerLedgerHandler
);
sellerRouter.get(
  "/payouts",
  validate({ query: paginationQuerySchema }),
  getSellerPayoutsHandler
);
sellerRouter.post(
  "/payouts",
  validate({ body: requestPayoutSchema }),
  postSellerPayoutHandler
);

sellerRouter.get(
  "/tickets",
  validate({ query: ticketsQuerySchema }),
  getSellerTicketsHandler
);
