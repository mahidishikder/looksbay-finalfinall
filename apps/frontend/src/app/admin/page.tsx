"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCents } from "@looksbay/shared";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@looksbay/ui";
import { apiClient } from "@/lib/api-client";
import { adminKeys } from "@/features/query-keys";
import { ErrorState, LoadingState } from "@/components/state-views";

interface AdminOverviewData {
  grossSalesCents: number;
  commissionCents: number;
  paidOrdersCount: number;
  newUsers30d: number;
  totalUsers: number;
  pendingSellersCount: number;
  pendingTemplatesCount: number;
  pendingVersionsCount: number;
  pendingRefundsCount: number;
  pendingPayoutsCount: number;
  series: { date: string; grossCents: number; commissionCents: number; ordersCount: number }[];
}

export default function AdminOverviewPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: adminKeys.overview(),
    queryFn: () => apiClient<AdminOverviewData>("/api/v1/admin/overview"),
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
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Platform Overview</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase text-[#59595e]">Gross Sales</p>
          <p className="mt-2 text-2xl font-black text-[#1d1d1f]">
            {formatCents(data.grossSalesCents)}
          </p>
          <p className="mt-1 text-xs text-[#59595e]">{data.paidOrdersCount} paid orders</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase text-[#59595e]">Platform Commission</p>
          <p className="mt-2 text-2xl font-black text-[#0077ed]">
            {formatCents(data.commissionCents)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase text-[#59595e]">Users</p>
          <p className="mt-2 text-2xl font-black text-[#1d1d1f]">{data.totalUsers}</p>
          <p className="mt-1 text-xs text-[#59595e]">+{data.newUsers30d} in 30 days</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase text-[#59595e]">Pending Queues</p>
          <p className="mt-2 text-2xl font-black text-amber-600">
            {data.pendingSellersCount +
              data.pendingTemplatesCount +
              data.pendingRefundsCount +
              data.pendingPayoutsCount}
          </p>
          <p className="mt-1 text-xs text-[#59595e]">
            {data.pendingTemplatesCount} templates · {data.pendingSellersCount} sellers ·{" "}
            {data.pendingPayoutsCount} payouts
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/admin/sellers">
          <Button variant="outline" size="sm">
            Seller Queue ({data.pendingSellersCount})
          </Button>
        </Link>
        <Link href="/admin/templates">
          <Button variant="outline" size="sm">
            Template Queue ({data.pendingTemplatesCount})
          </Button>
        </Link>
        <Link href="/admin/refunds">
          <Button variant="outline" size="sm">
            Refund Requests ({data.pendingRefundsCount})
          </Button>
        </Link>
        <Link href="/admin/payouts">
          <Button variant="outline" size="sm">
            Payout Queue ({data.pendingPayoutsCount})
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>30-Day Gross Sales &amp; Commission</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.series}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5ea" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v: number) => `$${Math.round(v / 100)}`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(value) => formatCents(Number(value ?? 0))} />
              <Bar dataKey="grossCents" name="Gross Sales" fill="#0077ed" radius={[4, 4, 0, 0]} />
              <Bar dataKey="commissionCents" name="Commission" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
