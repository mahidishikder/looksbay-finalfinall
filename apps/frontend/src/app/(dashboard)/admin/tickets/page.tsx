"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { apiClientWithMeta } from "@/lib/api-client";
import { adminKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface AdminTicketRow {
  id: string;
  subject: string;
  status: string;
  updatedAt: string;
  user: { name: string; email: string };
  template: { title: string } | null;
  _count: { messages: number };
}

const columns: ColumnDef<AdminTicketRow, unknown>[] = [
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
    id: "user",
    header: "User",
    enableSorting: false,
    cell: ({ row }) => row.original.user.email,
  },
  {
    id: "template",
    header: "Template",
    enableSorting: false,
    cell: ({ row }) => row.original.template?.title || "General",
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

function AdminTicketsInner() {
  const searchParams = useSearchParams();
  const page = Number(searchParams.get("page") || "1");
  const q = searchParams.get("q") || "";

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: "20",
    ...(q ? { q } : {}),
  });

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: adminKeys.tickets({ page, q }),
    queryFn: () =>
      apiClientWithMeta<AdminTicketRow[]>(`/api/v1/admin/tickets?${qs.toString()}`),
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
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Support Tickets</h1>
      <DataTable
        columns={columns}
        data={data?.data ?? []}
        meta={data?.meta}
        isLoading={isLoading}
        isFetching={isFetching}
        searchPlaceholder="Search subject or user email..."
      />
    </div>
  );
}

export default function AdminTicketsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading tickets...</div>}>
      <AdminTicketsInner />
    </Suspense>
  );
}
