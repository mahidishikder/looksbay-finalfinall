import { Router } from "express";
import {
  buyerOrdersQuerySchema,
  checkoutQuoteSchema,
  createCheckoutSchema,
  createTicketMessageSchema,
  createTicketSchema,
  idParamSchema,
  paginationQuerySchema,
  refundRequestSchema,
  templateIdParamSchema,
  ticketsQuerySchema,
  updateFulfillmentSchema,
  updateMeSchema,
  updateTicketSchema,
  upsertReviewSchema,
} from "@looksbay/shared";
import { requireAuth } from "../../middleware/auth.js";
import { checkoutLimiter, ticketLimiter } from "../../middleware/rate-limit.js";
import { validate } from "../../middleware/validate.js";
import {
  addTicketMessageHandler,
  checkoutQuoteHandler,
  createCheckoutHandler,
  createTicketHandler,
  deleteReviewHandler,
  deleteWishlistHandler,
  downloadLicenseHandler,
  getLicensesHandler,
  getMeHandler,
  getMyReviewsHandler,
  getOrderByIdHandler,
  getOrderInvoiceHandler,
  getOrdersHandler,
  getOverviewHandler,
  getTicketDetailHandler,
  getTicketsHandler,
  getWishlistHandler,
  patchFulfillmentHandler,
  patchMeHandler,
  patchTicketHandler,
  putReviewHandler,
  putWishlistHandler,
  requestRefundHandler,
} from "./buyer.controller.js";

export const buyerRouter: Router = Router();

buyerRouter.use(requireAuth);

buyerRouter.get("/me", getMeHandler);
buyerRouter.patch("/me", validate({ body: updateMeSchema }), patchMeHandler);
buyerRouter.get("/me/overview", getOverviewHandler);

buyerRouter.post(
  "/checkout/quote",
  checkoutLimiter,
  validate({ body: checkoutQuoteSchema }),
  checkoutQuoteHandler
);
buyerRouter.post(
  "/checkout",
  checkoutLimiter,
  validate({ body: createCheckoutSchema }),
  createCheckoutHandler
);

buyerRouter.get("/me/orders", validate({ query: buyerOrdersQuerySchema }), getOrdersHandler);
buyerRouter.get("/me/orders/:id", validate({ params: idParamSchema }), getOrderByIdHandler);
buyerRouter.get(
  "/me/orders/:id/invoice",
  validate({ params: idParamSchema }),
  getOrderInvoiceHandler
);
buyerRouter.post(
  "/me/orders/:id/refund-request",
  validate({ params: idParamSchema, body: refundRequestSchema }),
  requestRefundHandler
);

buyerRouter.get("/me/licenses", validate({ query: paginationQuerySchema }), getLicensesHandler);
buyerRouter.post(
  "/me/licenses/:id/download",
  validate({ params: idParamSchema }),
  downloadLicenseHandler
);

buyerRouter.patch(
  "/me/fulfillments/:id",
  validate({ params: idParamSchema, body: updateFulfillmentSchema }),
  patchFulfillmentHandler
);

buyerRouter.get("/me/wishlist", validate({ query: paginationQuerySchema }), getWishlistHandler);
buyerRouter.put(
  "/me/wishlist/:templateId",
  validate({ params: templateIdParamSchema }),
  putWishlistHandler
);
buyerRouter.delete(
  "/me/wishlist/:templateId",
  validate({ params: templateIdParamSchema }),
  deleteWishlistHandler
);

buyerRouter.get("/me/reviews", validate({ query: paginationQuerySchema }), getMyReviewsHandler);
buyerRouter.put(
  "/me/reviews/:templateId",
  validate({ params: templateIdParamSchema, body: upsertReviewSchema }),
  putReviewHandler
);
buyerRouter.delete(
  "/me/reviews/:templateId",
  validate({ params: templateIdParamSchema }),
  deleteReviewHandler
);

buyerRouter.get("/tickets", validate({ query: ticketsQuerySchema }), getTicketsHandler);
buyerRouter.post(
  "/tickets",
  ticketLimiter,
  validate({ body: createTicketSchema }),
  createTicketHandler
);
buyerRouter.get("/tickets/:id", validate({ params: idParamSchema }), getTicketDetailHandler);
buyerRouter.post(
  "/tickets/:id/messages",
  ticketLimiter,
  validate({ params: idParamSchema, body: createTicketMessageSchema }),
  addTicketMessageHandler
);
buyerRouter.patch(
  "/tickets/:id",
  validate({ params: idParamSchema, body: updateTicketSchema }),
  patchTicketHandler
);
