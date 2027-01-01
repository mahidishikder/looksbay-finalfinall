"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { formatCents } from "@looksbay/shared";
import { apiClientWithMeta } from "@/lib/api-client";
import { sellerKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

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

const columns: ColumnDef<SaleRow, unknown>[] = [
  { accessorKey: "number", header: "Order #", enableSorting: false },
  {
    id: "template",
    header: "Template",
    enableSorting: false,
    cell: ({ row }) => row.original.template.title,
  },
  {
    id: "buyer",
    header: "Buyer",
    enableSorting: false,
    cell: ({ row }) => row.original.buyer.name,
  },
  {
    accessorKey: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    id: "gross",
    header: "Gross",
    enableSorting: false,
    cell: ({ row }) => formatCents(row.original.totalCents),
  },
  {
    id: "commission",
    header: "Commission",
    enableSorting: false,
    cell: ({ row }) => `-${formatCents(row.original.commissionCents)}`,
  },
  {
    id: "net",
    header: "Your Net",
    enableSorting: false,
    cell: ({ row }) => (
      <span className="font-bold text-emerald-700">
        {formatCents(row.original.sellerNetCents)}
      </span>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Date",
    enableSorting: false,
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(),
  },
];

function SalesInner() {
  const searchParams = useSearchParams();
  const page = Number(searchParams.get("page") || "1");
  const q = searchParams.get("q") || "";

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: "20",
    ...(q ? { q } : {}),
  });

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: sellerKeys.sales({ page, q }),
    queryFn: () => apiClientWithMeta<SaleRow[]>(`/api/v1/seller/sales?${qs.toString()}`),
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
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Sales History</h1>
      <DataTable
        columns={columns}
        data={data?.data ?? []}
        meta={data?.meta}
        isLoading={isLoading}
        isFetching={isFetching}
        searchPlaceholder="Search order # or template..."
      />
    </div>
  );
}

export default function SellerSalesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading sales...</div>}>
      <SalesInner />
    </Suspense>
  );
}
