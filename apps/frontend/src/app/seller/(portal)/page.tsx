"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Clock,
  DollarSign,
  Eye,
  Layers,
  Plus,
  ShoppingBag,
  TrendingUp,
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
import { sellerKeys } from "@/features/query-keys";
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

interface SellerOverviewData {
  range: "7d" | "30d" | "90d" | "1y";
  grossCents: number;
  netCents: number;
  salesCount: number;
  totalSales?: number;
  viewCount: number;
  conversionRate: number;
  averageRating: number;
  availableBalanceCents: number;
  pendingBalanceCents: number;
  series: {
    date: string;
    grossCents: number;
    netCents: number;
    salesCount: number;
  }[];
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

interface SaleRow {
  id: string;
  number: string;
  status: string;
  totalCents: number;
  commissionCents: number;
  sellerNetCents: number;
  createdAt: string;
  template: { title: string; deliveryType: string };
  buyer: { name: string };
}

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

export default function SellerOverviewPage() {
  const [range, setRange] = useState<"7d" | "30d" | "90d" | "1y">("30d");

  const overviewQuery = useQuery({
    queryKey: sellerKeys.overview(range),
    queryFn: () =>
      apiClient<SellerOverviewData>(`/api/v1/seller/overview?range=${range}`),
  });

  const salesQuery = useQuery({
    queryKey: sellerKeys.sales({ page: 1, pageSize: 5 }),
    queryFn: () =>
      apiClientWithMeta<SaleRow[]>("/api/v1/seller/sales?page=1&pageSize=5"),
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
  const last7 = data.series.slice(-7);

  const sparklinePoints = data.series.slice(-30).map((pt) => ({
    label: formatShortDate(pt.date),
    value: Number((pt.netCents / 100).toFixed(2)),
  }));

  const dotMatrixValues = data.series.map((pt) =>
    Math.max(0, Math.round(pt.grossCents / 100))
  );

  const chartSeries = data.series.slice(-30).map((pt) => ({
    date: formatShortDate(pt.date),
    primary: Number((pt.grossCents / 100).toFixed(2)),
    secondary: Number((pt.netCents / 100).toFixed(2)),
  }));

  const activityBars = (last7.length > 0 ? last7 : data.series.slice(-7)).map(
    (pt) => ({
      label: formatShortDate(pt.date).split(" ")[1] ?? pt.date.slice(-2),
      value: pt.salesCount,
    })
  );

  const totalBalances = data.availableBalanceCents + data.pendingBalanceCents;
  const availPct =
    totalBalances > 0
      ? Math.round((data.availableBalanceCents / totalBalances) * 100)
      : 100;
  const pendingPct = totalBalances > 0 ? Math.max(0, 100 - availPct) : 0;

  const recentSales = salesQuery.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Creator Studio Overview
          </h1>
          <p className="text-xs text-muted-foreground">
            Track template sales, net payouts, conversion rate &amp; buyer feedback
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-border bg-card p-0.5">
            {(["7d", "30d", "90d", "1y"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-colors ${
                  range === r
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <Link href="/seller/templates/new">
            <Button
              size="sm"
              className="bg-[#4fd1c5] text-[#0a0a0a] hover:bg-[#38b2ac]"
            >
              <Plus className="h-3.5 w-3.5" />
              New Template
            </Button>
          </Link>
        </div>
      </div>

      {/* Top Row: 3 Bento Metric Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <DashCard className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">
                Net Earnings ({range})
              </p>
              <span className="inline-flex items-center rounded-md border border-[#4fd1c5]/30 bg-[#4fd1c5]/10 px-2 py-0.5 text-[11px] font-medium text-[#4fd1c5]">
                {data.conversionRate}% CVR
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <p className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {formatCents(data.netCents)}
              </p>
              <span className="text-xs text-muted-foreground">
                {data.salesCount} orders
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
                Gross Volume ({range})
              </p>
              <span className="inline-flex items-center rounded-md border border-border bg-secondary px-2 py-0.5 text-[11px] font-medium text-foreground">
                Avail: {formatCents(data.availableBalanceCents)}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <p className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {formatCents(data.grossCents)}
              </p>
              <span className="text-xs text-muted-foreground">gross storefront</span>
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
                Sales &amp; Rating
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {data.viewCount.toLocaleString()} total template views
              </p>
            </div>
            <Link
              href="/seller/payouts"
              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Payouts <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="my-2">
            <RadialTickGauge
              total={data.salesCount.toLocaleString()}
              label="Range Orders"
              fillRatio={Math.min(0.95, Math.max(0.2, data.conversionRate / 12))}
              icon={<TrendingUp className="h-4 w-4 text-[#4fd1c5]" />}
            />
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs text-muted-foreground">
            <span>Average Rating</span>
            <span className="font-mono font-semibold text-foreground">
              {data.averageRating.toFixed(2)} / 5.0
            </span>
          </div>
        </DashCard>
      </div>

      {/* Middle Row: Earnings Overview Chart (8 Cols) + Sales Activity & 4 KPIs (4 Cols) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <DashCard className="xl:col-span-8 flex flex-col justify-between">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Revenue vs. Seller Net ({range})
              </p>
              <div className="mt-1 flex items-baseline gap-3">
                <h2 className="font-mono text-2xl font-bold tracking-tight text-foreground">
                  {formatCents(data.netCents)}
                </h2>
                <span className="text-xs text-[#4fd1c5]">
                  from {formatCents(data.grossCents)} gross
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-foreground" />
                Gross
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#4fd1c5]" />
                Your Net
              </span>
            </div>
          </div>

          <OrderOverviewChart
            data={chartSeries}
            primaryLabel="Gross Sales"
            secondaryLabel="Seller Net"
            valuePrefix="$"
          />
        </DashCard>

        <div className="xl:col-span-4 flex flex-col gap-4">
          <DashCard>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Recent Sales Velocity
                </p>
                <p className="text-xs text-muted-foreground">Daily unit count</p>
              </div>
              <span className="rounded-md border border-border px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                7d
              </span>
            </div>
            <SegmentedActivityChart bars={activityBars} />
          </DashCard>

          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/seller/payouts"
              className="group rounded-xl border border-border bg-card p-4 transition-colors hover:border-[#4fd1c5]/50"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md border border-border bg-background p-1.5 text-muted-foreground group-hover:text-foreground">
                  <DollarSign className="h-3.5 w-3.5" />
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <p className="mt-3 font-mono text-lg font-bold text-foreground">
                {formatCents(data.availableBalanceCents)}
              </p>
              <p className="text-xs text-muted-foreground">Available Balance</p>
            </Link>

            <Link
              href="/seller/payouts"
              className="group rounded-xl border border-border bg-card p-4 transition-colors hover:border-[#4fd1c5]/50"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md border border-border bg-background p-1.5 text-muted-foreground group-hover:text-foreground">
                  <Clock className="h-3.5 w-3.5" />
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <p className="mt-3 font-mono text-lg font-bold text-foreground">
                {formatCents(data.pendingBalanceCents)}
              </p>
              <p className="text-xs text-muted-foreground">Pending Clearing</p>
            </Link>

            <Link
              href="/seller/sales"
              className="group rounded-xl border border-border bg-card p-4 transition-colors hover:border-[#4fd1c5]/50"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md border border-border bg-background p-1.5 text-muted-foreground group-hover:text-foreground">
                  <ShoppingBag className="h-3.5 w-3.5" />
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <p className="mt-3 font-mono text-lg font-bold text-foreground">
                {(data.totalSales ?? data.salesCount).toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">Lifetime Sales</p>
            </Link>

            <Link
              href="/seller/templates"
              className="group rounded-xl border border-border bg-card p-4 transition-colors hover:border-[#4fd1c5]/50"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md border border-border bg-background p-1.5 text-muted-foreground group-hover:text-foreground">
                  <Eye className="h-3.5 w-3.5" />
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <p className="mt-3 font-mono text-lg font-bold text-foreground">
                {data.viewCount.toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">Catalog Views</p>
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Sales Table (8 Cols) + Top Templates & Balance Breakdown (4 Cols) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <DashCard className="xl:col-span-8 p-0 overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Recent Sales Orders
              </h2>
              <p className="text-xs text-muted-foreground">
                Latest purchases &amp; creator earnings settlements
              </p>
            </div>
            <Link href="/seller/sales">
              <Button variant="outline" size="sm">
                View All
              </Button>
            </Link>
          </div>

          <div className="overflow-x-auto">
            {salesQuery.isLoading ? (
              <div className="p-5">
                <LoadingState rows={4} />
              </div>
            ) : recentSales.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No sales yet. Publish a template to start selling.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order #</TableHead>
                    <TableHead>Buyer</TableHead>
                    <TableHead>Template</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Your Net</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentSales.map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell className="font-mono text-xs font-semibold text-foreground">
                        {sale.number}
                      </TableCell>
                      <TableCell className="text-xs text-foreground">
                        {sale.buyer.name}
                      </TableCell>
                      <TableCell>
                        <p className="text-xs font-medium text-foreground">
                          {sale.template.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {sale.template.deliveryType}
                        </p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={sale.status} />
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold text-[#4fd1c5]">
                        {formatCents(sale.sellerNetCents)}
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
                href="/seller/templates"
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <Layers className="h-3.5 w-3.5" /> Manage
              </Link>
            </div>
            {data.topTemplates.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No templates published yet.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {data.topTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/seller/templates/${tpl.id}`}
                        className="block truncate text-xs font-medium text-foreground hover:text-[#4fd1c5]"
                      >
                        {tpl.title}
                      </Link>
                      <p className="text-[11px] text-muted-foreground">
                        {tpl.salesCount} sales · {tpl.viewCount} views ·{" "}
                        {formatCents(tpl.priceCents)}
                      </p>
                    </div>
                    <StatusBadge status={tpl.status} />
                  </div>
                ))}
              </div>
            )}
          </DashCard>

          <DashCard>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Payout Balance Split
              </h2>
              <span className="font-mono text-xs text-muted-foreground">
                {formatCents(totalBalances)}
              </span>
            </div>
            <DistributionBar
              segments={[
                {
                  label: "Available to Withdraw",
                  valueLabel: formatCents(data.availableBalanceCents),
                  percent: availPct,
                  colorClass: "bg-[#4fd1c5]",
                },
                {
                  label: "Pending Clearing",
                  valueLabel: formatCents(data.pendingBalanceCents),
                  percent: pendingPct,
                  colorClass: "bg-foreground",
                },
              ]}
            />
          </DashCard>
        </div>
      </div>
    </div>
  );
}
