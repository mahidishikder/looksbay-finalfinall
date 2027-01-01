import type { TemplateListQuery } from "@looksbay/shared";

export const templateKeys = {
  all: ["templates"] as const,
  list: (params: Partial<TemplateListQuery>) => [...templateKeys.all, "list", params] as const,
  detail: (slug: string) => [...templateKeys.all, "detail", slug] as const,
  reviews: (slug: string, page: number) =>
    [...templateKeys.all, "reviews", slug, page] as const,
};

export const categoryKeys = {
  all: ["categories"] as const,
  list: () => [...categoryKeys.all, "list"] as const,
};

export const sellerPublicKeys = {
  all: ["sellers"] as const,
  detail: (handle: string, page: number) =>
    [...sellerPublicKeys.all, handle, page] as const,
};

export const buyerKeys = {
  all: ["buyer"] as const,
  me: () => [...buyerKeys.all, "me"] as const,
  overview: () => [...buyerKeys.all, "overview"] as const,
  orders: (params: Record<string, unknown>) => [...buyerKeys.all, "orders", params] as const,
  order: (id: string) => [...buyerKeys.all, "order", id] as const,
  licenses: (params: Record<string, unknown>) => [...buyerKeys.all, "licenses", params] as const,
  wishlist: (params: Record<string, unknown>) => [...buyerKeys.all, "wishlist", params] as const,
  reviews: (params: Record<string, unknown>) => [...buyerKeys.all, "reviews", params] as const,
  tickets: (params: Record<string, unknown>) => [...buyerKeys.all, "tickets", params] as const,
  ticket: (id: string) => [...buyerKeys.all, "ticket", id] as const,
};

export const sellerKeys = {
  all: ["seller"] as const,
  application: () => [...sellerKeys.all, "application"] as const,
  profile: () => [...sellerKeys.all, "profile"] as const,
  overview: (range: string) => [...sellerKeys.all, "overview", range] as const,
  templates: (params: Record<string, unknown>) => [...sellerKeys.all, "templates", params] as const,
  template: (id: string) => [...sellerKeys.all, "template", id] as const,
  sales: (params: Record<string, unknown>) => [...sellerKeys.all, "sales", params] as const,
  fulfillments: (params: Record<string, unknown>) =>
    [...sellerKeys.all, "fulfillments", params] as const,
  reviews: (params: Record<string, unknown>) => [...sellerKeys.all, "reviews", params] as const,
  coupons: (params: Record<string, unknown>) => [...sellerKeys.all, "coupons", params] as const,
  balance: () => [...sellerKeys.all, "balance"] as const,
  ledger: (params: Record<string, unknown>) => [...sellerKeys.all, "ledger", params] as const,
  payouts: (params: Record<string, unknown>) => [...sellerKeys.all, "payouts", params] as const,
  tickets: (params: Record<string, unknown>) => [...sellerKeys.all, "tickets", params] as const,
};

export const adminKeys = {
  all: ["admin"] as const,
  overview: () => [...adminKeys.all, "overview"] as const,
  users: (params: Record<string, unknown>) => [...adminKeys.all, "users", params] as const,
  sellers: (params: Record<string, unknown>) => [...adminKeys.all, "sellers", params] as const,
  templates: (params: Record<string, unknown>) => [...adminKeys.all, "templates", params] as const,
  template: (id: string) => [...adminKeys.all, "template", id] as const,
  categories: (params: Record<string, unknown>) =>
    [...adminKeys.all, "categories", params] as const,
  orders: (params: Record<string, unknown>) => [...adminKeys.all, "orders", params] as const,
  order: (id: string) => [...adminKeys.all, "order", id] as const,
  refunds: (params: Record<string, unknown>) => [...adminKeys.all, "refunds", params] as const,
  payouts: (params: Record<string, unknown>) => [...adminKeys.all, "payouts", params] as const,
  reviews: (params: Record<string, unknown>) => [...adminKeys.all, "reviews", params] as const,
  tickets: (params: Record<string, unknown>) => [...adminKeys.all, "tickets", params] as const,
  settings: () => [...adminKeys.all, "settings"] as const,
  auditLogs: (params: Record<string, unknown>) => [...adminKeys.all, "audit-logs", params] as const,
};
