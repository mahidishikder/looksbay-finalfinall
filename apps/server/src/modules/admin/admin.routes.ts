import { Router } from "express";
import {
  adminAuditLogsQuerySchema,
  adminOrdersQuerySchema,
  adminPayoutsQuerySchema,
  adminRefundsQuerySchema,
  adminReviewsQuerySchema,
  adminSellersQuerySchema,
  adminTemplatesQuerySchema,
  adminUsersQuerySchema,
  banUserSchema,
  createCategorySchema,
  featureTemplateSchema,
  idParamSchema,
  markPayoutPaidSchema,
  optionalNoteSchema,
  paginationQuerySchema,
  rejectReasonSchema,
  ticketsQuerySchema,
  updateCategorySchema,
  updatePlatformSettingsSchema,
  updateReviewVisibilitySchema,
} from "@looksbay/shared";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  approvePayoutHandler,
  approveRefundHandler,
  approveSellerHandler,
  approveTemplateHandler,
  approveVersionHandler,
  banUserHandler,
  deleteAdminCategoryHandler,
  featureTemplateHandler,
  getAdminAuditLogsHandler,
  getAdminCategoriesHandler,
  getAdminOrderByIdHandler,
  getAdminOrdersHandler,
  getAdminOverviewHandler,
  getAdminPayoutsHandler,
  getAdminRefundsHandler,
  getAdminReviewsHandler,
  getAdminSellersHandler,
  getAdminSettingsHandler,
  getAdminTemplateByIdHandler,
  getAdminTemplatesHandler,
  getAdminTicketsHandler,
  getAdminUsersHandler,
  markPayoutPaidHandler,
  patchAdminCategoryHandler,
  patchAdminReviewHandler,
  patchAdminSettingsHandler,
  postAdminCategoryHandler,
  rejectPayoutHandler,
  rejectRefundHandler,
  rejectSellerHandler,
  rejectTemplateHandler,
  rejectVersionHandler,
  suspendSellerHandler,
  suspendTemplateHandler,
  unbanUserHandler,
} from "./admin.controller.js";

export const adminRouter: Router = Router();

adminRouter.use(requireAuth, requireRole("ADMIN"));

adminRouter.get("/overview", getAdminOverviewHandler);

adminRouter.get("/users", validate({ query: adminUsersQuerySchema }), getAdminUsersHandler);
adminRouter.post(
  "/users/:id/ban",
  validate({ params: idParamSchema, body: banUserSchema }),
  banUserHandler
);
adminRouter.post(
  "/users/:id/unban",
  validate({ params: idParamSchema }),
  unbanUserHandler
);

adminRouter.get("/sellers", validate({ query: adminSellersQuerySchema }), getAdminSellersHandler);
adminRouter.post(
  "/sellers/:id/approve",
  validate({ params: idParamSchema }),
  approveSellerHandler
);
adminRouter.post(
  "/sellers/:id/reject",
  validate({ params: idParamSchema, body: rejectReasonSchema }),
  rejectSellerHandler
);
adminRouter.post(
  "/sellers/:id/suspend",
  validate({ params: idParamSchema, body: rejectReasonSchema }),
  suspendSellerHandler
);

adminRouter.get(
  "/templates",
  validate({ query: adminTemplatesQuerySchema }),
  getAdminTemplatesHandler
);
adminRouter.get(
  "/templates/:id",
  validate({ params: idParamSchema }),
  getAdminTemplateByIdHandler
);
adminRouter.post(
  "/templates/:id/approve",
  validate({ params: idParamSchema }),
  approveTemplateHandler
);
adminRouter.post(
  "/templates/:id/reject",
  validate({ params: idParamSchema, body: rejectReasonSchema }),
  rejectTemplateHandler
);
adminRouter.post(
  "/templates/:id/suspend",
  validate({ params: idParamSchema, body: rejectReasonSchema }),
  suspendTemplateHandler
);
adminRouter.patch(
  "/templates/:id/feature",
  validate({ params: idParamSchema, body: featureTemplateSchema }),
  featureTemplateHandler
);

adminRouter.post(
  "/versions/:id/approve",
  validate({ params: idParamSchema }),
  approveVersionHandler
);
adminRouter.post(
  "/versions/:id/reject",
  validate({ params: idParamSchema }),
  rejectVersionHandler
);

adminRouter.get(
  "/categories",
  validate({ query: paginationQuerySchema }),
  getAdminCategoriesHandler
);
adminRouter.post(
  "/categories",
  validate({ body: createCategorySchema }),
  postAdminCategoryHandler
);
adminRouter.patch(
  "/categories/:id",
  validate({ params: idParamSchema, body: updateCategorySchema }),
  patchAdminCategoryHandler
);
adminRouter.delete(
  "/categories/:id",
  validate({ params: idParamSchema }),
  deleteAdminCategoryHandler
);

adminRouter.get("/orders", validate({ query: adminOrdersQuerySchema }), getAdminOrdersHandler);
adminRouter.get("/orders/:id", validate({ params: idParamSchema }), getAdminOrderByIdHandler);

adminRouter.get("/refunds", validate({ query: adminRefundsQuerySchema }), getAdminRefundsHandler);
adminRouter.post(
  "/refunds/:id/approve",
  validate({ params: idParamSchema, body: optionalNoteSchema }),
  approveRefundHandler
);
adminRouter.post(
  "/refunds/:id/reject",
  validate({ params: idParamSchema, body: rejectReasonSchema }),
  rejectRefundHandler
);

adminRouter.get("/payouts", validate({ query: adminPayoutsQuerySchema }), getAdminPayoutsHandler);
adminRouter.post(
  "/payouts/:id/approve",
  validate({ params: idParamSchema }),
  approvePayoutHandler
);
adminRouter.post(
  "/payouts/:id/mark-paid",
  validate({ params: idParamSchema, body: markPayoutPaidSchema }),
  markPayoutPaidHandler
);
adminRouter.post(
  "/payouts/:id/reject",
  validate({ params: idParamSchema, body: rejectReasonSchema }),
  rejectPayoutHandler
);

adminRouter.get("/reviews", validate({ query: adminReviewsQuerySchema }), getAdminReviewsHandler);
adminRouter.patch(
  "/reviews/:id",
  validate({ params: idParamSchema, body: updateReviewVisibilitySchema }),
  patchAdminReviewHandler
);

adminRouter.get("/tickets", validate({ query: ticketsQuerySchema }), getAdminTicketsHandler);

adminRouter.get("/settings", getAdminSettingsHandler);
adminRouter.patch(
  "/settings",
  validate({ body: updatePlatformSettingsSchema }),
  patchAdminSettingsHandler
);

adminRouter.get(
  "/audit-logs",
  validate({ query: adminAuditLogsQuerySchema }),
  getAdminAuditLogsHandler
);
