"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PlatformSettings } from "@looksbay/shared";
import { Button, Card, Input, Label, toast } from "@looksbay/ui";
import { apiClient, ApiError } from "@/lib/api-client";
import { adminKeys } from "@/features/query-keys";
import { ErrorState, LoadingState } from "@/components/state-views";

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const [commissionBpsDraft, setCommissionBps] = useState<string | null>(null);
  const [holdDaysDraft, setHoldDays] = useState<string | null>(null);
  const [minPayoutUsdDraft, setMinPayoutUsd] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: adminKeys.settings(),
    queryFn: () => apiClient<PlatformSettings>("/api/v1/admin/settings"),
  });

  const commissionBps = commissionBpsDraft ?? (data ? String(data.commissionBps) : "2000");
  const holdDays = holdDaysDraft ?? (data ? String(data.holdDays) : "14");
  const minPayoutUsd = minPayoutUsdDraft ?? (data ? String(data.minPayoutCents / 100) : "50");

  const saveMutation = useMutation({
    mutationFn: () =>
      apiClient("/api/v1/admin/settings", {
        method: "PATCH",
        body: JSON.stringify({
          commissionBps: Number(commissionBps),
          holdDays: Number(holdDays),
          minPayoutCents: Math.round(Number(minPayoutUsd) * 100),
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.settings() });
      toast.success("Platform settings updated");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to save settings");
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

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Platform Settings</h1>

      <Card className="p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="s-bps">Commission Rate (basis points, 2000 = 20%)</Label>
            <Input
              id="s-bps"
              type="number"
              min={0}
              max={9000}
              value={commissionBps}
              onChange={(e) => setCommissionBps(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-hold">Seller Earnings Hold Period (days)</Label>
            <Input
              id="s-hold"
              type="number"
              min={0}
              max={90}
              value={holdDays}
              onChange={(e) => setHoldDays(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-min">Minimum Payout (USD)</Label>
            <Input
              id="s-min"
              type="number"
              min={1}
              value={minPayoutUsd}
              onChange={(e) => setMinPayoutUsd(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? "Saving..." : "Save Settings"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
