"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { formatCents } from "@looksbay/shared";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@looksbay/ui";
import { apiClient } from "@/lib/api-client";
import { buyerKeys } from "@/features/query-keys";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface BuyerOverview {
  totalSpentCents: number;
  ordersCount: number;
  templatesOwnedCount: number;
  pendingTransfersCount: number;
  recentOrders: {
    id: string;
    number: string;
    status: string;
    totalCents: number;
    createdAt: string;
    template: { title: string; slug: string; deliveryType: string };
  }[];
}

export default function BuyerDashboardPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: buyerKeys.overview(),
    queryFn: () => apiClient<BuyerOverview>("/api/v1/me/overview"),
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
        <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Overview</h1>
        <Link href="/templates">
          <Button size="sm">Browse Templates</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#59595e]">
            Total Spent
          </p>
          <p className="mt-2 text-2xl font-black text-[#1d1d1f]">
            {formatCents(data.totalSpentCents)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#59595e]">
            Orders
          </p>
          <p className="mt-2 text-2xl font-black text-[#1d1d1f]">{data.ordersCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#59595e]">
            Templates Owned
          </p>
          <p className="mt-2 text-2xl font-black text-[#1d1d1f]">{data.templatesOwnedCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#59595e]">
            Pending Transfers
          </p>
          <p className="mt-2 text-2xl font-black text-[#1d1d1f]">{data.pendingTransfersCount}</p>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Orders</CardTitle>
          <Link href="/dashboard/orders" className="text-xs font-semibold text-[#0077ed] hover:underline">
            View all
          </Link>
        </CardHeader>
        <CardContent>
          {data.recentOrders.length === 0 ? (
            <EmptyState
              title="No orders yet"
              description="Explore the template marketplace to purchase your first website template."
              action={
                <Link href="/templates">
                  <Button size="sm">Explore Templates</Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-black/6">
              {data.recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <Link
                      href={`/dashboard/orders/${order.id}`}
                      className="text-sm font-bold text-[#1d1d1f] hover:text-[#0077ed]"
                    >
                      {order.template.title}
                    </Link>
                    <p className="text-xs text-[#59595e]">
                      {order.number} · {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={order.status} />
                    <span className="text-sm font-bold text-[#1d1d1f]">
                      {formatCents(order.totalCents)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
