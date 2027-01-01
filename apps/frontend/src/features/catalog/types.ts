import type { DeliveryType, PaginationMeta, Platform } from "@looksbay/shared";

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  publishedCount?: number;
}

export interface PublicTemplateItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  platform: Platform;
  deliveryType: DeliveryType;
  priceCents: number;
  compareAtCents: number | null;
  demoUrl: string | null;
  tags: string[];
  isFeatured: boolean;
  salesCount: number;
  ratingAvg: number;
  ratingCount: number;
  publishedAt: string | null;
  category: { id: string; name: string; slug: string };
  seller: { id: string; handle: string; displayName: string };
  media: { id: string; url: string; alt: string | null; sortOrder: number }[];
}

export interface PublicTemplateDetail extends PublicTemplateItem {
  description: string;
  features: string[];
  viewCount: number;
  seller: {
    id: string;
    handle: string;
    displayName: string;
    bio: string | null;
    website: string | null;
    avatarUrl: string | null;
  };
  latestVersion: {
    id: string;
    version: string;
    fileSize: number | null;
    changelog: string | null;
    createdAt: string;
  } | null;
}

export interface PublicReviewItem {
  id: string;
  rating: number;
  comment: string;
  sellerReply: string | null;
  createdAt: string;
  user: { id: string; name: string; image: string | null };
}

export interface PublicCatalogResponse {
  items: PublicTemplateItem[];
  meta: PaginationMeta;
}
