"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Clock,
  CreditCard,
  KeyRound,
  MessageSquare,
  Package,
  Receipt,
  Sparkles,
} from "lucide-react";
import { formatCents } from "@looksbay/shared";
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@looksbay/ui";
import { apiClient, apiClientWithMeta } from "@/lib/api-client";
import { buyerKeys } from "@/features/query-keys";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";
import { DashCard } from "@/components/dashboard-widgets";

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
    template: {
      title: string;
      slug: string;
      deliveryType: string;
    };
  }[];
}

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
    } | null;
  };
  template: {
    id: string;
    title: string;
    slug: string;
    platform: string;
    deliveryType: "DOWNLOAD" | "TRANSFER";
  };
}

export default function BuyerDashboardPage() {
  const overviewQuery = useQuery({
    queryKey: buyerKeys.overview(),
    queryFn: () => apiClient<BuyerOverview>("/api/v1/me/overview"),
  });

  const licensesQuery = useQuery({
    queryKey: buyerKeys.licenses({ page: 1, pageSize: 4 }),
    queryFn: () =>
      apiClientWithMeta<LicenseRow[]>("/api/v1/me/licenses?page=1&pageSize=4"),
  });

  if (overviewQuery.isLoading) {
    return <LoadingState rows={5} />;
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <ErrorState
        message={
          overviewQuery.error instanceof Error
            ? overviewQuery.error.message
            : undefined
        }
        onRetry={() => {
          void overviewQuery.refetch();
        }}
      />
    );
  }

  const data = overviewQuery.data;
  const licenses = licensesQuery.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Account Overview
          </h1>
          <p className="text-xs text-muted-foreground">
            Manage purchased templates, license keys, invoices &amp; transfer status
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/dashboard/purchases">
            <Button variant="outline" size="sm">
              My Downloads
            </Button>
          </Link>
          <Link href="/templates">
            <Button
              size="sm"
              className="bg-[#4fd1c5] text-[#0a0a0a] hover:bg-[#38b2ac]"
            >
              Browse Templates
            </Button>
          </Link>
        </div>
      </div>

      {/* Top Row: 4 Bento KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashCard className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="rounded-md border border-border bg-background p-2 text-muted-foreground">
              <CreditCard className="h-4 w-4" />
            </span>
            <Link
              href="/dashboard/orders"
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Invoices
            </Link>
          </div>
          <div className="mt-4">
            <p className="font-mono text-2xl font-bold tracking-tight text-foreground">
              {formatCents(data.totalSpentCents)}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">Total Spent</p>
          </div>
        </DashCard>

        <DashCard className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="rounded-md border border-border bg-background p-2 text-muted-foreground">
              <Receipt className="h-4 w-4" />
            </span>
            <Link
              href="/dashboard/orders"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              History <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="mt-4">
            <p className="font-mono text-2xl font-bold tracking-tight text-foreground">
              {data.ordersCount}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">Orders Placed</p>
          </div>
        </DashCard>

        <DashCard className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="rounded-md border border-border bg-background p-2 text-[#4fd1c5]">
              <Package className="h-4 w-4" />
            </span>
            <Link
              href="/dashboard/purchases"
              className="inline-flex items-center gap-1 text-xs text-[#4fd1c5] hover:underline"
            >
              Access <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="mt-4">
            <p className="font-mono text-2xl font-bold tracking-tight text-foreground">
              {data.templatesOwnedCount}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Templates Owned
            </p>
          </div>
        </DashCard>

        <DashCard className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="rounded-md border border-border bg-background p-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
            </span>
            <Link
              href="/dashboard/purchases"
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Queue
            </Link>
          </div>
          <div className="mt-4">
            <p className="font-mono text-2xl font-bold tracking-tight text-foreground">
              {data.pendingTransfersCount}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Pending Transfers
            </p>
          </div>
        </DashCard>
      </div>

      {/* Bottom Row: Recent Orders (8 Cols) + Licenses & Creator Actions (4 Cols) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <DashCard className="xl:col-span-8 p-0 overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Recent Orders
              </h2>
              <p className="text-xs text-muted-foreground">
                Your latest template checkouts and downloadable invoices
              </p>
            </div>
            <Link href="/dashboard/orders">
              <Button variant="outline" size="sm">
                View All
              </Button>
            </Link>
          </div>

          {data.recentOrders.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No orders yet"
                description="Browse our curated templates marketplace to make your first purchase."
                action={
                  <Link href="/templates">
                    <Button size="sm">Explore Catalog</Button>
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order #</TableHead>
                    <TableHead>Template</TableHead>
                    <TableHead>Delivery</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recentOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell>
                        <Link
                          href={`/dashboard/orders/${order.id}`}
                          className="font-mono text-xs font-semibold text-foreground hover:text-[#4fd1c5]"
                        >
                          {order.number}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/dashboard/orders/${order.id}`}
                          className="text-xs font-medium text-foreground hover:text-[#4fd1c5]"
                        >
                          {order.template.title}
                        </Link>
                        <p className="text-[11px] text-muted-foreground">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </p>
                      </TableCell>
                      <TableCell>
                        <span className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                          {order.template.deliveryType}
                        </span>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={order.status} />
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold text-foreground">
                        {formatCents(order.totalCents)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </DashCard>

        <div className="xl:col-span-4 flex flex-col gap-4">
          <DashCard>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <KeyRound className="h-4 w-4 text-[#4fd1c5]" />
                Active Licenses
              </h2>
              <Link
                href="/dashboard/purchases"
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                All keys
              </Link>
            </div>

            {licensesQuery.isLoading ? (
              <LoadingState rows={3} />
            ) : licenses.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Purchased license keys will appear here after checkout.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {licenses.map((lic) => (
                  <div
                    key={lic.id}
                    className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        href="/dashboard/purchases"
                        className="block truncate text-xs font-medium text-foreground hover:text-[#4fd1c5]"
                      >
                        {lic.template.title}
                      </Link>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {lic.key.slice(0, 14)}...
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {lic.template.platform}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </DashCard>

          <DashCard className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Quick Links
                </p>
                <p className="text-xs text-muted-foreground">
                  Get help or open your creator storefront
                </p>
              </div>
              <Sparkles className="h-4 w-4 text-[#4fd1c5]" />
            </div>

            <div className="grid grid-cols-1 gap-2">
              <Link href="/dashboard/tickets">
                <Button variant="outline" size="sm" className="w-full justify-between">
                  <span className="flex items-center gap-2">
                    <MessageSquare className="h-3.5 w-3.5" />
                    Support Tickets
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
              <Link href="/seller/apply">
                <Button
                  size="sm"
                  className="w-full justify-between bg-[#4fd1c5] text-[#0a0a0a] hover:bg-[#38b2ac]"
                >
                  <span>Become a Creator</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </DashCard>
        </div>
      </div>
    </div>
  );
}
