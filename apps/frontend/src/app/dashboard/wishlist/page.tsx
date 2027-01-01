"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { formatCents } from "@looksbay/shared";
import { Badge, Button, Card, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta, ApiError } from "@/lib/api-client";
import { buyerKeys } from "@/features/query-keys";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-views";

interface WishlistRow {
  createdAt: string;
  template: {
    id: string;
    slug: string;
    title: string;
    summary: string;
    platform: string;
    priceCents: number;
    thumbnailUrl: string | null;
  };
}

export default function BuyerWishlistPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: buyerKeys.wishlist({ page: 1 }),
    queryFn: () => apiClientWithMeta<WishlistRow[]>("/api/v1/me/wishlist?pageSize=50"),
  });

  const removeMutation = useMutation({
    mutationFn: (templateId: string) =>
      apiClient(`/api/v1/me/wishlist/${encodeURIComponent(templateId)}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: buyerKeys.all });
      toast.success("Removed from wishlist");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to remove item");
    },
  });

  if (isLoading) return <LoadingState />;
  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => refetch()}
      />
    );
  }

  const items = data?.data ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Saved Wishlist</h1>

      {items.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Save favorite templates while browsing so you can compare and purchase later."
          action={
            <Link href="/templates">
              <Button size="sm">Browse Templates</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ template }) => (
            <Card key={template.id} className="overflow-hidden flex flex-col justify-between">
              <Link href={`/templates/${template.slug}`} className="block bg-[#f5f5f7] p-3">
                <div className="aspect-[16/10] overflow-hidden rounded-xl bg-white">
                  <img
                    src={template.thumbnailUrl || "/images/service-templates.jpg"}
                    alt={template.title}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </Link>
              <div className="p-4 space-y-2">
                <Badge variant="secondary">{template.platform}</Badge>
                <Link
                  href={`/templates/${template.slug}`}
                  className="block text-base font-bold text-[#1d1d1f] hover:text-[#0077ed]"
                >
                  {template.title}
                </Link>
                <p className="text-xs text-[#59595e] line-clamp-2">{template.summary}</p>
                <div className="flex items-center justify-between pt-2">
                  <span className="font-extrabold text-[#1d1d1f]">
                    {formatCents(template.priceCents)}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove from wishlist"
                      onClick={() => removeMutation.mutate(template.id)}
                    >
                      <Trash2 size={15} className="text-red-600" />
                    </Button>
                    <Link href={`/checkout/${template.slug}`}>
                      <Button size="sm">Buy</Button>
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
