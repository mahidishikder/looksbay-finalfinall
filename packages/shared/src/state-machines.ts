import type {
  FulfillmentStatus,
  OrderStatus,
  PayoutStatus,
  RefundStatus,
  SellerStatus,
  TemplateStatus,
  TicketStatus,
} from "./enums.js";

const SELLER_TRANSITIONS: Record<SellerStatus, readonly SellerStatus[]> = {
  PENDING: ["APPROVED", "REJECTED", "SUSPENDED"],
  APPROVED: ["SUSPENDED"],
  REJECTED: ["PENDING", "SUSPENDED"],
  SUSPENDED: ["APPROVED"],
};

const TEMPLATE_TRANSITIONS: Record<TemplateStatus, readonly TemplateStatus[]> = {
  DRAFT: ["PENDING_REVIEW", "SUSPENDED"],
  PENDING_REVIEW: ["PUBLISHED", "REJECTED", "SUSPENDED"],
  PUBLISHED: ["UNPUBLISHED", "SUSPENDED"],
  REJECTED: ["PENDING_REVIEW", "SUSPENDED"],
  UNPUBLISHED: ["PUBLISHED", "PENDING_REVIEW", "SUSPENDED"],
  SUSPENDED: ["PUBLISHED", "UNPUBLISHED"],
};

const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["PAID", "FAILED", "EXPIRED"],
  PAID: ["REFUNDED"],
  FAILED: [],
  EXPIRED: [],
  REFUNDED: [],
};

const FULFILLMENT_TRANSITIONS: Record<FulfillmentStatus, readonly FulfillmentStatus[]> = {
  AWAITING_BUYER: ["AWAITING_SELLER"],
  AWAITING_SELLER: ["DELIVERED"],
  DELIVERED: [],
};

const PAYOUT_TRANSITIONS: Record<PayoutStatus, readonly PayoutStatus[]> = {
  REQUESTED: ["APPROVED", "REJECTED"],
  APPROVED: ["PAID", "REJECTED"],
  PAID: [],
  REJECTED: [],
};

const REFUND_TRANSITIONS: Record<RefundStatus, readonly RefundStatus[]> = {
  REQUESTED: ["APPROVED", "REJECTED"],
  APPROVED: [],
  REJECTED: [],
};

const TICKET_TRANSITIONS: Record<TicketStatus, readonly TicketStatus[]> = {
  OPEN: ["ANSWERED", "CLOSED"],
  ANSWERED: ["OPEN", "CLOSED"],
  CLOSED: ["OPEN"],
};

export function canTransitionSeller(from: SellerStatus, to: SellerStatus): boolean {
  return SELLER_TRANSITIONS[from].includes(to);
}

export function canTransitionTemplate(from: TemplateStatus, to: TemplateStatus): boolean {
  return TEMPLATE_TRANSITIONS[from].includes(to);
}

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export function canTransitionFulfillment(
  from: FulfillmentStatus,
  to: FulfillmentStatus
): boolean {
  return FULFILLMENT_TRANSITIONS[from].includes(to);
}

export function canTransitionPayout(from: PayoutStatus, to: PayoutStatus): boolean {
  return PAYOUT_TRANSITIONS[from].includes(to);
}

export function canTransitionRefund(from: RefundStatus, to: RefundStatus): boolean {
  return REFUND_TRANSITIONS[from].includes(to);
}

export function canTransitionTicket(from: TicketStatus, to: TicketStatus): boolean {
  return TICKET_TRANSITIONS[from].includes(to);
}
