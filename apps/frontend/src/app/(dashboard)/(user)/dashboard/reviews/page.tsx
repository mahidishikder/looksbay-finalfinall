"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star, Trash2 } from "lucide-react";
import { Button, Card, Label, Textarea, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta, ApiError } from "@/lib/api-client";
import { buyerKeys } from "@/features/query-keys";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-views";

interface MyReviewRow {
  id: string;
  templateId: string;
  rating: number;
  comment: string;
  sellerReply: string | null;
  createdAt: string;
  template: { id: string; title: string; slug: string };
}

interface OwnedLicense {
  id: string;
  revokedAt: string | null;
  template: { id: string; title: string; slug: string };
}

export default function BuyerReviewsPage() {
  const queryClient = useQueryClient();
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const reviewsQuery = useQuery({
    queryKey: buyerKeys.reviews({ page: 1 }),
    queryFn: () => apiClientWithMeta<MyReviewRow[]>("/api/v1/me/reviews?pageSize=50"),
  });

  const licensesQuery = useQuery({
    queryKey: buyerKeys.licenses({ page: 1 }),
    queryFn: () => apiClientWithMeta<OwnedLicense[]>("/api/v1/me/licenses?pageSize=50"),
  });

  const upsertMutation = useMutation({
    mutationFn: (payload: { templateId: string; rating: number; comment: string }) =>
      apiClient(`/api/v1/me/reviews/${encodeURIComponent(payload.templateId)}`, {
        method: "PUT",
        body: JSON.stringify({ rating: payload.rating, comment: payload.comment }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: buyerKeys.all });
      setComment("");
      setSelectedTemplateId("");
      toast.success("Review saved");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to save review");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (templateId: string) =>
      apiClient(`/api/v1/me/reviews/${encodeURIComponent(templateId)}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: buyerKeys.all });
      toast.success("Review deleted");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not delete review");
    },
  });

  if (reviewsQuery.isLoading || licensesQuery.isLoading) return <LoadingState />;
  if (reviewsQuery.isError) {
    return (
      <ErrorState
        message={reviewsQuery.error instanceof Error ? reviewsQuery.error.message : undefined}
        onRetry={() => reviewsQuery.refetch()}
      />
    );
  }

  const reviews = reviewsQuery.data?.data ?? [];
  const activeLicenses = (licensesQuery.data?.data ?? []).filter((l) => !l.revokedAt);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">My Reviews</h1>

      {activeLicenses.length > 0 ? (
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-extrabold text-[#1d1d1f]">Write or Update a Review</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedTemplateId) return;
              upsertMutation.mutate({ templateId: selectedTemplateId, rating, comment });
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="rev-tpl">Purchased Template</Label>
                <select
                  id="rev-tpl"
                  required
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground"
                >
                  <option value="">Select template...</option>
                  {activeLicenses.map((lic) => (
                    <option key={lic.id} value={lic.template.id}>
                      {lic.template.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rev-rating">Rating (1–5)</Label>
                <select
                  id="rev-rating"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rev-comment">Your Review</Label>
              <Textarea
                id="rev-comment"
                required
                minLength={10}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share how this template worked for your project..."
              />
            </div>

            <Button type="submit" disabled={upsertMutation.isPending}>
              {upsertMutation.isPending ? "Saving..." : "Submit Review"}
            </Button>
          </form>
        </Card>
      ) : null}

      {reviews.length === 0 ? (
        <EmptyState
          title="No reviews written yet"
          description="Purchase a template to share verified feedback with the community."
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <Card key={rev.id} className="p-5 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    href={`/templates/${rev.template.slug}`}
                    className="text-base font-bold text-[#1d1d1f] hover:text-[#0077ed]"
                  >
                    {rev.template.title}
                  </Link>
                  <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-amber-600">
                    <Star size={13} className="fill-amber-400 text-amber-400" />
                    {rev.rating}.0 · {new Date(rev.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedTemplateId(rev.templateId);
                      setRating(rev.rating);
                      setComment(rev.comment);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Delete review"
                    onClick={() => deleteMutation.mutate(rev.templateId)}
                  >
                    <Trash2 size={15} className="text-red-600" />
                  </Button>
                </div>
              </div>
              <p className="text-sm text-[#515154]">{rev.comment}</p>
              {rev.sellerReply ? (
                <div className="rounded-xl bg-[#f5f5f7] p-3 text-xs text-[#515154]">
                  <strong>Seller reply:</strong> {rev.sellerReply}
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
