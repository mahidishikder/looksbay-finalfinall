import { Badge } from "@looksbay/ui";

const STATUS_VARIANTS: Record<
  string,
  "default" | "secondary" | "success" | "warning" | "destructive" | "outline"
> = {
  PUBLISHED: "success",
  APPROVED: "success",
  PAID: "success",
  DELIVERED: "success",
  ANSWERED: "success",
  PENDING_REVIEW: "warning",
  PENDING: "warning",
  REQUESTED: "warning",
  AWAITING_BUYER: "warning",
  AWAITING_SELLER: "warning",
  OPEN: "default",
  DRAFT: "secondary",
  UNPUBLISHED: "secondary",
  CLOSED: "secondary",
  EXPIRED: "secondary",
  REJECTED: "destructive",
  FAILED: "destructive",
  REFUNDED: "destructive",
  SUSPENDED: "destructive",
  DOWNLOAD: "default",
  TRANSFER: "outline",
  ADMIN: "default",
  SELLER: "success",
  USER: "secondary",
};

export function StatusBadge({ status }: { status: string }) {
  const variant = STATUS_VARIANTS[status] ?? "secondary";
  return <Badge variant={variant}>{status.replace(/_/g, " ")}</Badge>;
}
