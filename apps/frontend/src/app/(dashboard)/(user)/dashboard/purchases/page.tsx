"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, KeyRound, Send } from "lucide-react";
import { Badge, Button, Card, Input, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta, ApiError } from "@/lib/api-client";
import { buyerKeys } from "@/features/query-keys";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface LicenseRow {
  id: string;
  key: string;
  revokedAt: string | null;
  createdAt: string;
  order: {
    id: string;
    number: string;
    fulfillment: {
      id: string;
      status: "AWAITING_BUYER" | "AWAITING_SELLER" | "DELIVERED";
      buyerEmail: string | null;
      note: string | null;
      deliveredAt: string | null;
    } | null;
  };
  template: {
    id: string;
    title: string;
    slug: string;
    platform: string;
    deliveryType: "DOWNLOAD" | "TRANSFER";
    thumbnailUrl: string | null;
    seller: { handle: string; displayName: string };
  };
}

export default function BuyerPurchasesPage() {
  const queryClient = useQueryClient();
  const [transferEmails, setTransferEmails] = useState<Record<string, string>>({});

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: buyerKeys.licenses({ page: 1 }),
    queryFn: () => apiClientWithMeta<LicenseRow[]>("/api/v1/me/licenses?pageSize=50"),
  });

  const downloadMutation = useMutation({
    mutationFn: (licenseId: string) =>
      apiClient<{ url: string; version: string }>(
        `/api/v1/me/licenses/${encodeURIComponent(licenseId)}/download`,
        { method: "POST" }
      ),
    onSuccess: (res) => {
      window.open(res.url, "_blank", "noopener,noreferrer");
      toast.success(`Download started (v${res.version})`);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Download failed");
    },
  });

  const submitTransferMutation = useMutation({
    mutationFn: ({ fulfillmentId, buyerEmail }: { fulfillmentId: string; buyerEmail: string }) =>
      apiClient(`/api/v1/me/fulfillments/${encodeURIComponent(fulfillmentId)}`, {
        method: "PATCH",
        body: JSON.stringify({ buyerEmail }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: buyerKeys.all });
      toast.success("Account email submitted to seller for site transfer");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not submit email");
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

  const licenses = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">
          Purchases &amp; Licenses
        </h1>
        <p className="mt-1 text-sm text-[#59595e]">
          Download template ZIP bundles or submit your platform email for hosted transfers.
        </p>
      </div>

      {licenses.length === 0 ? (
        <EmptyState
          title="No owned templates yet"
          description="Your purchased templates, license keys, and downloads will appear here."
          action={
            <Link href="/templates">
              <Button size="sm">Browse Templates</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {licenses.map((lic) => {
            const fulfillment = lic.order.fulfillment;
            return (
              <Card key={lic.id} className="p-5 sm:p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-4">
                    <img
                      src={lic.template.thumbnailUrl || "/images/service-templates.jpg"}
                      alt={lic.template.title}
                      className="h-20 w-28 shrink-0 rounded-xl border border-black/8 object-cover"
                    />
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">{lic.template.platform}</Badge>
                        <Badge variant="outline">{lic.template.deliveryType}</Badge>
                        {lic.revokedAt ? <StatusBadge status="REFUNDED" /> : null}
                      </div>
                      <Link
                        href={`/templates/${lic.template.slug}`}
                        className="block text-lg font-extrabold text-[#1d1d1f] hover:text-[#0077ed]"
                      >
                        {lic.template.title}
                      </Link>
                      <p className="flex items-center gap-1.5 font-mono text-xs text-[#59595e]">
                        <KeyRound size={13} />
                        {lic.key}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 sm:items-end">
                    {lic.revokedAt ? (
                      <span className="text-xs font-semibold text-red-600">
                        License revoked
                      </span>
                    ) : lic.template.deliveryType === "DOWNLOAD" ? (
                      <Button
                        type="button"
                        disabled={downloadMutation.isPending}
                        onClick={() => downloadMutation.mutate(lic.id)}
                      >
                        <Download size={15} />
                        Download ZIP
                      </Button>
                    ) : fulfillment ? (
                      <div className="w-full sm:w-80 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#59595e]">
                            Transfer Status
                          </span>
                          <StatusBadge status={fulfillment.status} />
                        </div>

                        {fulfillment.status === "DELIVERED" ? (
                          <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
                            Transferred to <strong>{fulfillment.buyerEmail}</strong>
                            {fulfillment.note ? ` — ${fulfillment.note}` : ""}
                          </p>
                        ) : (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const email = (
                                transferEmails[fulfillment.id] ??
                                fulfillment.buyerEmail ??
                                ""
                              ).trim();
                              if (!email) return;
                              submitTransferMutation.mutate({
                                fulfillmentId: fulfillment.id,
                                buyerEmail: email,
                              });
                            }}
                            className="flex gap-2"
                          >
                            <Input
                              type="email"
                              required
                              placeholder={`Your ${lic.template.platform} email`}
                              value={
                                transferEmails[fulfillment.id] ??
                                fulfillment.buyerEmail ??
                                ""
                              }
                              onChange={(e) =>
                                setTransferEmails((prev) => ({
                                  ...prev,
                                  [fulfillment.id]: e.target.value,
                                }))
                              }
                            />
                            <Button
                              type="submit"
                              size="sm"
                              disabled={submitTransferMutation.isPending}
                            >
                              <Send size={13} />
                              Send
                            </Button>
                          </form>
                        )}
                      </div>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
