"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Download,
  Layers,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Store,
  Wallet,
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
import { adminKeys, templateKeys } from "@/features/query-keys";
import type { PublicTemplateItem } from "@/features/catalog/types";
import { ErrorState, LoadingState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";
import {
  DashCard,
  DistributionBar,
  DotMatrixBarChart,
  OrderOverviewChart,
  RadialTickGauge,
  SegmentedActivityChart,
  SparklineMiniChart,
} from "@/components/dashboard-widgets";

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
  series: {
    date: string;
    grossCents: number;
    commissionCents: number;
    ordersCount: number;
  }[];
}

interface AdminOrderRow {
  id: string;
  number: string;
  status: string;
  totalCents: number;
  commissionCents: number;
  createdAt: string;
  buyer: { name: string; email: string };
  template: { title: string; seller: { displayName: string } };
}

type RangeWindow = "7d" | "14d" | "30d";

function formatShortDate(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthName = months[monthIdx] ?? parts[1];
  return `${monthName} ${day}`;
}

export default function AdminOverviewPage() {
  const [rangeWindow, setRangeWindow] = useState<RangeWindow>("30d");

  const overviewQuery = useQuery({
    queryKey: adminKeys.overview(),
    queryFn: () => apiClient<AdminOverviewData>("/api/v1/admin/overview"),
  });

  const ordersQuery = useQuery({
    queryKey: adminKeys.orders({ page: 1, pageSize: 6 }),
    queryFn: () =>
      apiClientWithMeta<AdminOrderRow[]>("/api/v1/admin/orders?page=1&pageSize=6"),
  });

  const templatesQuery = useQuery({
    queryKey: templateKeys.list({ sort: "popular", pageSize: 5 }),
    queryFn: () =>
      apiClientWithMeta<PublicTemplateItem[]>(
        "/api/v1/templates?sort=popular&pageSize=5"
      ),
  });

  if (overviewQuery.isLoading) {
    return <LoadingState rows={6} />;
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
  const windowSize = rangeWindow === "7d" ? 7 : rangeWindow === "14d" ? 14 : 30;
  const activeSeries = data.series.slice(-windowSize);
  const last7Series = data.series.slice(-7);

  const rangeGrossCents = activeSeries.reduce((sum, pt) => sum + pt.grossCents, 0);
  const rangeOrdersCount = activeSeries.reduce((sum, pt) => sum + pt.ordersCount, 0);

  const commissionRatePct =
    data.grossSalesCents > 0
      ? Math.round((data.commissionCents / data.grossSalesCents) * 100)
      : 0;
  const sellerShareCents = Math.max(0, data.grossSalesCents - data.commissionCents);

  const pendingTotal =
    data.pendingSellersCount +
    data.pendingTemplatesCount +
    data.pendingVersionsCount +
    data.pendingRefundsCount +
    data.pendingPayoutsCount;

  const orderGaugeFill =
    data.paidOrdersCount > 0
      ? Math.min(0.96, Math.max(0.28, data.paidOrdersCount / (data.paidOrdersCount + pendingTotal + 4)))
      : 0.16;

  const sparklinePoints = activeSeries.map((pt) => ({
    label: formatShortDate(pt.date),
    value: Number((pt.grossCents / 100).toFixed(2)),
  }));

  const dotMatrixValues = activeSeries.map((pt) =>
    Math.max(0, Math.round(pt.commissionCents / 100))
  );

  const orderOverviewData = activeSeries.map((pt) => ({
    date: formatShortDate(pt.date),
    primary: Number((pt.grossCents / 100).toFixed(2)),
    secondary: Number((pt.commissionCents / 100).toFixed(2)),
  }));

  const activityBars = (last7Series.length > 0 ? last7Series : activeSeries.slice(-7)).map(
    (pt) => ({
      label: formatShortDate(pt.date).split(" ")[1] ?? pt.date.slice(-2),
      value: pt.ordersCount,
    })
  );

  const recentOrders = ordersQuery.data?.data ?? [];
  const topTemplates = templatesQuery.data?.data ?? [];

  const handleExportCsv = () => {
    const header = "date,gross_usd,commission_usd,orders\n";
    const rows = activeSeries
      .map(
        (pt) =>
          `${pt.date},${(pt.grossCents / 100).toFixed(2)},${(pt.commissionCents / 100).toFixed(2)},${pt.ordersCount}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `looksbay-admin-${rangeWindow}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            eCommerce Overview
          </h1>
          <p className="text-xs text-muted-foreground">
            Marketplace gross sales, fee revenue, user growth &amp; moderation queues
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-border bg-card p-0.5">
            {(["7d", "14d", "30d"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setRangeWindow(option)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  rangeWindow === option
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {option.toUpperCase()}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void overviewQuery.refetch();
              void ordersQuery.refetch();
            }}
            aria-label="Refresh dashboard"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleExportCsv}
            className="bg-[#4fd1c5] text-[#0a0a0a] hover:bg-[#38b2ac]"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
        </div>
      </div>

      {/* Top Row: 3 Bento Metric Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <DashCard className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">Total Sales</p>
              <span className="inline-flex items-center rounded-md border border-[#4fd1c5]/30 bg-[#4fd1c5]/10 px-2 py-0.5 text-[11px] font-medium text-[#4fd1c5]">
                +{data.paidOrdersCount} paid
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <p className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {formatCents(data.grossSalesCents)}
              </p>
              <span className="text-xs text-muted-foreground">
                all-time GMV
              </span>
            </div>
          </div>
          <div className="mt-4">
            <SparklineMiniChart data={sparklinePoints} />
          </div>
        </DashCard>

        <DashCard className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">
                Platform Commission
              </p>
              <span className="inline-flex items-center rounded-md border border-border bg-secondary px-2 py-0.5 text-[11px] font-medium text-foreground">
                {commissionRatePct}% fee rate
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <p className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {formatCents(data.commissionCents)}
              </p>
              <span className="text-xs text-muted-foreground">net platform take</span>
            </div>
          </div>
          <div className="mt-4">
            <DotMatrixBarChart values={dotMatrixValues} />
          </div>
        </DashCard>

        <DashCard className="flex flex-col justify-between md:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Orders &amp; Users
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                +{data.newUsers30d} new users in 30d
              </p>
            </div>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Details <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="my-2">
            <RadialTickGauge
              total={data.paidOrdersCount.toLocaleString()}
              label="Paid Orders"
              fillRatio={orderGaugeFill}
              icon={<ShoppingBag className="h-4 w-4 text-[#4fd1c5]" />}
            />
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs text-muted-foreground">
            <span>Total Accounts</span>
            <span className="font-mono font-semibold text-foreground">
              {data.totalUsers.toLocaleString()}
            </span>
          </div>
        </DashCard>
      </div>

      {/* Middle Row: Order Overview Spline (8 Cols) + Activity & 4 Mini KPI Cards (4 Cols) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <DashCard className="xl:col-span-8 flex flex-col justify-between">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Order Overview ({rangeWindow})
              </p>
              <div className="mt-1 flex items-baseline gap-3">
                <h2 className="font-mono text-2xl font-bold tracking-tight text-foreground">
                  {formatCents(rangeGrossCents)}
                </h2>
                <span className="text-xs text-[#4fd1c5]">
                  {rangeOrdersCount} orders in window
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-foreground" />
                Gross Volume
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#4fd1c5]" />
                Commission
              </span>
            </div>
          </div>

          <OrderOverviewChart
            data={orderOverviewData}
            primaryLabel="Gross Sales"
            secondaryLabel="Commission"
            valuePrefix="$"
          />
        </DashCard>

        <div className="xl:col-span-4 flex flex-col gap-4">
          <DashCard>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Order Activity
                </p>
                <p className="text-xs text-muted-foreground">Last 7 days checkout cadence</p>
              </div>
              <span className="rounded-md border border-border px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                7d
              </span>
            </div>
            <SegmentedActivityChart bars={activityBars} />
          </DashCard>

          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/admin/sellers"
              className="group rounded-xl border border-border bg-card p-4 transition-colors hover:border-[#4fd1c5]/50"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md border border-border bg-background p-1.5 text-muted-foreground group-hover:text-foreground">
                  <Store className="h-3.5 w-3.5" />
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold text-foreground">
                {data.pendingSellersCount}
              </p>
              <p className="text-xs text-muted-foreground">Pending Sellers</p>
            </Link>

            <Link
              href="/admin/templates"
              className="group rounded-xl border border-border bg-card p-4 transition-colors hover:border-[#4fd1c5]/50"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md border border-border bg-background p-1.5 text-muted-foreground group-hover:text-foreground">
                  <Layers className="h-3.5 w-3.5" />
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold text-foreground">
                {data.pendingTemplatesCount}
              </p>
              <p className="text-xs text-muted-foreground">
                Templates ({data.pendingVersionsCount} ver)
              </p>
            </Link>

            <Link
              href="/admin/refunds"
              className="group rounded-xl border border-border bg-card p-4 transition-colors hover:border-[#4fd1c5]/50"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md border border-border bg-background p-1.5 text-muted-foreground group-hover:text-foreground">
                  <RotateCcw className="h-3.5 w-3.5" />
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold text-foreground">
                {data.pendingRefundsCount}
              </p>
              <p className="text-xs text-muted-foreground">Pending Refunds</p>
            </Link>

            <Link
              href="/admin/payouts"
              className="group rounded-xl border border-border bg-card p-4 transition-colors hover:border-[#4fd1c5]/50"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md border border-border bg-background p-1.5 text-muted-foreground group-hover:text-foreground">
                  <Wallet className="h-3.5 w-3.5" />
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold text-foreground">
                {data.pendingPayoutsCount}
              </p>
              <p className="text-xs text-muted-foreground">Pending Payouts</p>
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Sales Orders Table (8 Cols) + Latest Templates & Distribution (4 Cols) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <DashCard className="xl:col-span-8 p-0 overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Recent Sales Orders
              </h2>
              <p className="text-xs text-muted-foreground">
                Live marketplace transactions and fee settlements
              </p>
            </div>
            <Link href="/admin/orders">
              <Button variant="outline" size="sm">
                View All
              </Button>
            </Link>
          </div>

          <div className="overflow-x-auto">
            {ordersQuery.isLoading ? (
              <div className="p-5">
                <LoadingState rows={4} />
              </div>
            ) : recentOrders.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No orders recorded yet.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Buyer</TableHead>
                    <TableHead>Template</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono text-xs font-semibold text-foreground">
                        {order.number}
                      </TableCell>
                      <TableCell>
                        <p className="text-xs font-medium text-foreground">
                          {order.buyer.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {order.buyer.email}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="text-xs font-medium text-foreground">
                          {order.template.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          by {order.template.seller.displayName}
                        </p>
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
            )}
          </div>
        </DashCard>

        <div className="xl:col-span-4 flex flex-col gap-4">
          <DashCard>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Top Templates
              </h2>
              <Link
                href="/admin/templates"
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Queue
              </Link>
            </div>
            {templatesQuery.isLoading ? (
              <LoadingState rows={3} />
            ) : topTemplates.length === 0 ? (
              <p className="text-xs text-muted-foreground">No published templates yet.</p>
            ) : (
              <div className="divide-y divide-border">
                {topTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-background font-mono text-xs font-semibold text-[#4fd1c5]">
                        {tpl.title.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/templates/${tpl.slug}`}
                          className="block truncate text-xs font-medium text-foreground hover:text-[#4fd1c5]"
                        >
                          {tpl.title}
                        </Link>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {tpl.category.name} · @{tpl.seller.handle}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-xs font-semibold text-foreground">
                        {formatCents(tpl.priceCents)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {tpl.salesCount} sales
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashCard>

          <DashCard>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Revenue Distribution
              </h2>
              <span className="font-mono text-xs text-muted-foreground">
                {formatCents(data.grossSalesCents)}
              </span>
            </div>
            <DistributionBar
              segments={[
                {
                  label: "Creator Net Payouts",
                  valueLabel: formatCents(sellerShareCents),
                  percent:
                    data.grossSalesCents > 0
                      ? Math.round((sellerShareCents / data.grossSalesCents) * 100)
                      : 85,
                  colorClass: "bg-foreground",
                },
                {
                  label: "Platform Fee",
                  valueLabel: formatCents(data.commissionCents),
                  percent:
                    data.grossSalesCents > 0
                      ? Math.max(4, commissionRatePct)
                      : 15,
                  colorClass: "bg-[#4fd1c5]",
                },
              ]}
            />
          </DashCard>
        </div>
      </div>
    </div>
  );
}
