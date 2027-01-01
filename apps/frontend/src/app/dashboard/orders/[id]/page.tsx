"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Download, FileText } from "lucide-react";
import { formatCents } from "@looksbay/shared";
import { Alert, Button, Card, Label, Textarea, toast } from "@looksbay/ui";
import { apiClient, ApiError } from "@/lib/api-client";
import { buyerKeys } from "@/features/query-keys";
import { ErrorState, LoadingState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface OrderDetail {
  id: string;
  number: string;
  status: string;
  priceCents: number;
  discountCents: number;
  totalCents: number;
  paidAt: string | null;
  createdAt: string;
  template: {
    id: string;
    title: string;
    slug: string;
    deliveryType: "DOWNLOAD" | "TRANSFER";
    seller: { handle: string; displayName: string };
  };
  license: { id: string; key: string; revokedAt: string | null } | null;
  fulfillment: {
    id: string;
    status: string;
    buyerEmail: string | null;
    note: string | null;
  } | null;
  refund: { id: string; status: string; reason: string; adminNote: string | null } | null;
}

export default function BuyerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const [refundReason, setRefundReason] = useState("");
  const [showRefundForm, setShowRefundForm] = useState(false);

  const { data: order, isLoading, isError, error, refetch } = useQuery({
    queryKey: buyerKeys.order(id),
    queryFn: () => apiClient<OrderDetail>(`/api/v1/me/orders/${encodeURIComponent(id)}`),
  });

  const refundMutation = useMutation({
    mutationFn: (reason: string) =>
      apiClient(`/api/v1/me/orders/${encodeURIComponent(id)}/refund-request`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: buyerKeys.order(id) });
      setShowRefundForm(false);
      setRefundReason("");
      toast.success("Refund request submitted for admin review");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to submit refund request");
    },
  });

  if (isLoading) return <LoadingState />;
  if (isError || !order) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/dashboard/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0077ed] hover:underline"
          >
            <ArrowLeft size={13} />
            Back to Orders
          </Link>
          <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">
            Order {order.number}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={order.status} />
          {(order.status === "PAID" || order.status === "REFUNDED") && (
            <a href={`/api/v1/me/orders/${encodeURIComponent(order.id)}/invoice`}>
              <Button variant="outline" size="sm">
                <FileText size={14} />
                Download Invoice PDF
              </Button>
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-extrabold text-[#1d1d1f]">Template &amp; License</h2>
          <p className="text-lg font-bold text-[#1d1d1f]">{order.template.title}</p>
          <p className="text-xs text-[#59595e]">
            Creator: {order.template.seller.displayName} (@{order.template.seller.handle})
          </p>
          {order.license ? (
            <div className="rounded-xl bg-[#f5f5f7] p-3.5 text-xs">
              <span className="text-[#59595e]">License Key: </span>
              <strong className="font-mono text-[#1d1d1f]">{order.license.key}</strong>
            </div>
          ) : null}
          {order.fulfillment ? (
            <div className="rounded-xl border border-black/8 p-3.5 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Transfer Fulfillment</span>
                <StatusBadge status={order.fulfillment.status} />
              </div>
              {order.fulfillment.buyerEmail ? (
                <p>Account email: {order.fulfillment.buyerEmail}</p>
              ) : null}
              {order.fulfillment.note ? <p>Seller note: {order.fulfillment.note}</p> : null}
            </div>
          ) : null}
          {order.status === "PAID" ? (
            <Link href="/dashboard/purchases">
              <Button size="sm">
                <Download size={14} />
                Go to Downloads &amp; Transfers
              </Button>
            </Link>
          ) : null}
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="text-base font-extrabold text-[#1d1d1f]">Payment Breakdown</h2>
          <div className="flex justify-between text-sm text-[#59595e]">
            <span>Template price</span>
            <span>{formatCents(order.priceCents)}</span>
          </div>
          {order.discountCents > 0 ? (
            <div className="flex justify-between text-sm text-emerald-700">
              <span>Discount</span>
              <span>-{formatCents(order.discountCents)}</span>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-black/8 pt-3 text-base font-extrabold text-[#1d1d1f]">
            <span>Total</span>
            <span>{formatCents(order.totalCents)}</span>
          </div>

          {order.refund ? (
            <Alert variant={order.refund.status === "APPROVED" ? "success" : "default"}>
              <p className="font-bold">Refund Request: {order.refund.status}</p>
              <p className="mt-1 text-xs">{order.refund.reason}</p>
              {order.refund.adminNote ? (
                <p className="mt-1 text-xs font-semibold">Admin note: {order.refund.adminNote}</p>
              ) : null}
            </Alert>
          ) : order.status === "PAID" ? (
            <div className="pt-3 border-t border-black/8">
              {!showRefundForm ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowRefundForm(true)}
                >
                  Request Refund
                </Button>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    refundMutation.mutate(refundReason);
                  }}
                  className="space-y-3"
                >
                  <Label htmlFor="refund-reason">Reason for refund request</Label>
                  <Textarea
                    id="refund-reason"
                    required
                    minLength={10}
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    placeholder="Explain the issue with the template..."
                  />
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" disabled={refundMutation.isPending}>
                      Submit Request
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowRefundForm(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </div>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
