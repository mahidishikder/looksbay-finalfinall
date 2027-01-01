"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { Button, Card, Textarea, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta, ApiError } from "@/lib/api-client";
import { sellerKeys } from "@/features/query-keys";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-views";

interface SellerReviewRow {
  id: string;
  rating: number;
  comment: string;
  sellerReply: string | null;
  createdAt: string;
  user: { name: string };
  template: { title: string; slug: string };
}

export default function SellerReviewsPage() {
  const queryClient = useQueryClient();
  const [replies, setReplies] = useState<Record<string, string>>({});

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: sellerKeys.reviews({ page: 1 }),
    queryFn: () => apiClientWithMeta<SellerReviewRow[]>("/api/v1/seller/reviews?pageSize=50"),
  });

  const replyMutation = useMutation({
    mutationFn: ({ id, reply }: { id: string; reply: string }) =>
      apiClient(`/api/v1/seller/reviews/${encodeURIComponent(id)}/reply`, {
        method: "POST",
        body: JSON.stringify({ reply }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sellerKeys.all });
      toast.success("Reply published");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to publish reply");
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
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Customer Reviews</h1>

      {items.length === 0 ? (
        <EmptyState
          title="No reviews yet"
          description="Verified buyer reviews on your templates will show up here."
        />
      ) : (
        <div className="space-y-4">
          {items.map((rev) => (
            <Card key={rev.id} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <strong className="text-base text-[#1d1d1f]">{rev.template.title}</strong>
                  <p className="text-xs text-[#59595e]">
                    By {rev.user.name} · {new Date(rev.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 font-bold text-amber-600 text-sm">
                  <Star size={14} className="fill-amber-400 text-amber-400" />
                  {rev.rating}.0
                </span>
              </div>
              <p className="text-sm text-[#515154]">{rev.comment}</p>
              {rev.sellerReply ? (
                <div className="rounded-xl bg-[#f5f5f7] p-3 text-xs text-[#515154]">
                  <strong>Your reply:</strong> {rev.sellerReply}
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = (replies[rev.id] ?? "").trim();
                    if (!text) return;
                    replyMutation.mutate({ id: rev.id, reply: text });
                  }}
                  className="space-y-2 pt-2"
                >
                  <Textarea
                    placeholder="Write a public reply to this buyer..."
                    value={replies[rev.id] ?? ""}
                    onChange={(e) => setReplies((p) => ({ ...p, [rev.id]: e.target.value }))}
                  />
                  <Button type="submit" size="sm" disabled={replyMutation.isPending}>
                    Post Reply
                  </Button>
                </form>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
