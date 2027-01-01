"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Plus } from "lucide-react";
import { formatCents } from "@looksbay/shared";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@looksbay/ui";
import { apiClient } from "@/lib/api-client";
import { sellerKeys } from "@/features/query-keys";
import { ErrorState, LoadingState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface SellerOverviewData {
  range: string;
  grossCents: number;
  netCents: number;
  salesCount: number;
  viewCount: number;
  conversionRate: number;
  averageRating: number;
  availableBalanceCents: number;
  pendingBalanceCents: number;
  series: { date: string; grossCents: number; netCents: number; salesCount: number }[];
  topTemplates: {
    id: string;
    title: string;
    slug: string;
    priceCents: number;
    salesCount: number;
    viewCount: number;
    ratingAvg: number;
    status: string;
  }[];
}

export default function SellerOverviewPage() {
  const [range, setRange] = useState<"7d" | "30d" | "90d" | "1y">("30d");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: sellerKeys.overview(range),
    queryFn: () =>
      apiClient<SellerOverviewData>(`/api/v1/seller/overview?range=${range}`),
  });

  if (isLoading) return <LoadingState />;
  if (isError || !data) {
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
        <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Seller Overview</h1>
        <div className="flex flex-wrap items-center gap-2">
          {(["7d", "30d", "90d", "1y"] as const).map((r) => (
            <Button
              key={r}
              type="button"
              size="sm"
              variant={range === r ? "default" : "outline"}
              onClick={() => setRange(r)}
            >
              {r.toUpperCase()}
            </Button>
          ))}
          <Link href="/seller/templates/new">
            <Button size="sm">
              <Plus size={14} />
              New Template
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase text-[#59595e]">Net Revenue ({range})</p>
          <p className="mt-2 text-2xl font-black text-[#1d1d1f]">
            {formatCents(data.netCents)}
          </p>
          <p className="mt-1 text-xs text-[#59595e]">Gross: {formatCents(data.grossCents)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase text-[#59595e]">Available Balance</p>
          <p className="mt-2 text-2xl font-black text-emerald-700">
            {formatCents(data.availableBalanceCents)}
          </p>
          <p className="mt-1 text-xs text-[#59595e]">
            Held: {formatCents(data.pendingBalanceCents)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase text-[#59595e]">
            Views · Conversion · Rating
          </p>
          <p className="mt-2 text-2xl font-black text-[#1d1d1f]">
            {data.salesCount} sales
          </p>
          <p className="mt-1 text-xs text-[#59595e]">
            {data.viewCount} views · {data.conversionRate}% conv · {data.averageRating.toFixed(1)}★
          </p>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Earnings Trend ({range})</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.series}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5ea" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis
                tickFormatter={(v: number) => `$${Math.round(v / 100)}`}
                tick={{ fontSize: 11 }}
              />
              <Tooltip
                formatter={(value) => formatCents(Number(value ?? 0))}
              />
              <Area
                type="monotone"
                dataKey="netCents"
                name="Seller Net"
                stroke="#0077ed"
                fill="#0077ed"
                fillOpacity={0.15}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Top Templates</CardTitle>
        </CardHeader>
        <CardContent>
          {data.topTemplates.length === 0 ? (
            <p className="text-sm text-[#59595e]">No templates published yet.</p>
          ) : (
            <div className="divide-y divide-black/6">
              {data.topTemplates.map((t) => (
                <div key={t.id} className="flex items-center justify-between py-3">
                  <div>
                    <Link
                      href={`/seller/templates/${t.id}`}
                      className="text-sm font-bold text-[#1d1d1f] hover:text-[#0077ed]"
                    >
                      {t.title}
                    </Link>
                    <p className="text-xs text-[#59595e]">
                      {t.salesCount} sales · {t.viewCount} views · {formatCents(t.priceCents)}
                    </p>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
