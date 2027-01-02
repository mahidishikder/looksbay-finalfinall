"use client";

import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { ORDER_STATUSES, formatCents } from "@looksbay/shared";
import { apiClientWithMeta } from "@/lib/api-client";
import { adminKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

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

const columns: ColumnDef<AdminOrderRow, unknown>[] = [
  {
    accessorKey: "number",
    header: "Order #",
    enableSorting: false,
    cell: ({ row }) => <span className="font-mono text-xs font-bold">{row.original.number}</span>,
  },
  {
    id: "buyer",
    header: "Buyer",
    enableSorting: false,
    cell: ({ row }) => (
      <div>
        <p className="font-semibold">{row.original.buyer.name}</p>
        <p className="text-xs text-[#59595e]">{row.original.buyer.email}</p>
      </div>
    ),
  },
  {
    id: "template",
    header: "Template",
    enableSorting: false,
    cell: ({ row }) => (
      <div>
        <p className="font-semibold">{row.original.template.title}</p>
        <p className="text-xs text-[#59595e]">by {row.original.template.seller.displayName}</p>
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "totalCents",
    header: "Total",
    enableSorting: false,
    cell: ({ row }) => formatCents(row.original.totalCents),
  },
  {
    accessorKey: "commissionCents",
    header: "Commission",
    enableSorting: false,
    cell: ({ row }) => formatCents(row.original.commissionCents),
  },
  {
    accessorKey: "createdAt",
    header: "Date",
    enableSorting: false,
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(),
  },
];

function AdminOrdersInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const page = Number(searchParams.get("page") || "1");
  const q = searchParams.get("q") || "";
  const status = searchParams.get("status") || "";

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: "20",
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
  });

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: adminKeys.orders({ page, q, status }),
    queryFn: () =>
      apiClientWithMeta<AdminOrderRow[]>(`/api/v1/admin/orders?${qs.toString()}`),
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
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Platform Orders</h1>
      <DataTable
        columns={columns}
        data={data?.data ?? []}
        meta={data?.meta}
        isLoading={isLoading}
        isFetching={isFetching}
        searchPlaceholder="Search order #, buyer email, template..."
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
            aria-label="Filter orders by status"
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

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading orders...</div>}>
      <AdminOrdersInner />
    </Suspense>
  );
}
