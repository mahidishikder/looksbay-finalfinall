"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { ORDER_STATUSES, formatCents } from "@looksbay/shared";
import { Button } from "@looksbay/ui";
import { apiClientWithMeta } from "@/lib/api-client";
import { buyerKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface OrderRow {
  id: string;
  number: string;
  status: string;
  totalCents: number;
  createdAt: string;
  template: { title: string; slug: string; deliveryType: string };
}

const columns: ColumnDef<OrderRow, unknown>[] = [
  {
    accessorKey: "number",
    header: "Order #",
    enableSorting: false,
    cell: ({ row }) => (
      <Link
        href={`/dashboard/orders/${row.original.id}`}
        className="font-mono text-xs font-bold text-[#0077ed] hover:underline"
      >
        {row.original.number}
      </Link>
    ),
  },
  {
    id: "template",
    header: "Template",
    enableSorting: false,
    cell: ({ row }) => (
      <span className="font-semibold text-[#1d1d1f]">{row.original.template.title}</span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "totalCents",
    header: "Total",
    cell: ({ row }) => (
      <span className="font-bold">{formatCents(row.original.totalCents)}</span>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Date",
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(),
  },
  {
    id: "actions",
    header: "",
    enableSorting: false,
    cell: ({ row }) => (
      <Link href={`/dashboard/orders/${row.original.id}`}>
        <Button variant="outline" size="sm">
          Details
        </Button>
      </Link>
    ),
  },
];

function OrdersInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = Number(searchParams.get("page") || "1");
  const q = searchParams.get("q") || "";
  const sort = searchParams.get("sort") || "createdAt:desc";
  const status = searchParams.get("status") || "";

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: "20",
    sort,
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
  });

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: buyerKeys.orders({ page, q, sort, status }),
    queryFn: () => apiClientWithMeta<OrderRow[]>(`/api/v1/me/orders?${qs.toString()}`),
    placeholderData: keepPreviousData,
  });

  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Orders &amp; Invoices</h1>

      <DataTable
        columns={columns}
        data={data?.data ?? []}
        meta={data?.meta}
        isLoading={isLoading}
        isFetching={isFetching}
        searchPlaceholder="Search order # or template..."
        filterSlot={
          <select
            value={status}
            onChange={(e) => {
              const next = new URLSearchParams(searchParams.toString());
              if (e.target.value) next.set("status", e.target.value);
              else next.delete("status");
              next.set("page", "1");
              router.replace(`${pathname}?${next.toString()}`, { scroll: false });
            }}
            aria-label="Filter by order status"
            className="h-10 rounded-xl border border-input bg-card px-3 text-sm text-foreground"
          >
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        }
      />
    </div>
  );
}

export default function BuyerOrdersPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#59595e]">Loading orders...</div>}>
      <OrdersInner />
    </Suspense>
  );
}
