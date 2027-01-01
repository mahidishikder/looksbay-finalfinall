"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { apiClientWithMeta } from "@/lib/api-client";
import { sellerKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface SellerTicketRow {
  id: string;
  subject: string;
  status: string;
  updatedAt: string;
  user: { name: string };
  template: { title: string } | null;
  _count: { messages: number };
}

const columns: ColumnDef<SellerTicketRow, unknown>[] = [
  {
    accessorKey: "subject",
    header: "Subject",
    enableSorting: false,
    cell: ({ row }) => (
      <Link
        href={`/dashboard/tickets/${row.original.id}`}
        className="font-bold text-[#0077ed] hover:underline"
      >
        {row.original.subject}
      </Link>
    ),
  },
  {
    id: "buyer",
    header: "Buyer",
    enableSorting: false,
    cell: ({ row }) => row.original.user.name,
  },
  {
    id: "template",
    header: "Template",
    enableSorting: false,
    cell: ({ row }) => row.original.template?.title || "—",
  },
  {
    accessorKey: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "updatedAt",
    header: "Updated",
    enableSorting: false,
    cell: ({ row }) => new Date(row.original.updatedAt).toLocaleDateString(),
  },
];

function SellerTicketsInner() {
  const searchParams = useSearchParams();
  const page = Number(searchParams.get("page") || "1");

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: sellerKeys.tickets({ page }),
    queryFn: () =>
      apiClientWithMeta<SellerTicketRow[]>(
        `/api/v1/seller/tickets?page=${page}&pageSize=20`
      ),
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
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Buyer Questions</h1>
      <DataTable
        columns={columns}
        data={data?.data ?? []}
        meta={data?.meta}
        isLoading={isLoading}
        isFetching={isFetching}
        enableSearch={false}
      />
    </div>
  );
}

export default function SellerTicketsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading tickets...</div>}>
      <SellerTicketsInner />
    </Suspense>
  );
}
