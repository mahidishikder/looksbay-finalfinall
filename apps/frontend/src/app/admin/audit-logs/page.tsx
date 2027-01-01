"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { apiClientWithMeta } from "@/lib/api-client";
import { adminKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface AuditLogRow {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  meta: Record<string, unknown> | null;
  createdAt: string;
  actor: { name: string; email: string };
}

const columns: ColumnDef<AuditLogRow, unknown>[] = [
  {
    accessorKey: "action",
    header: "Action",
    enableSorting: false,
    cell: ({ row }) => <StatusBadge status={row.original.action} />,
  },
  {
    id: "actor",
    header: "Admin Actor",
    enableSorting: false,
    cell: ({ row }) => row.original.actor.email,
  },
  {
    id: "entity",
    header: "Entity",
    enableSorting: false,
    cell: ({ row }) => `${row.original.entity} (${row.original.entityId})`,
  },
  {
    id: "meta",
    header: "Metadata",
    enableSorting: false,
    cell: ({ row }) => (
      <span className="font-mono text-xs text-[#59595e]">
        {row.original.meta ? JSON.stringify(row.original.meta) : "—"}
      </span>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Timestamp",
    enableSorting: false,
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleString(),
  },
];

function AuditLogsInner() {
  const searchParams = useSearchParams();
  const page = Number(searchParams.get("page") || "1");

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: adminKeys.auditLogs({ page }),
    queryFn: () =>
      apiClientWithMeta<AuditLogRow[]>(
        `/api/v1/admin/audit-logs?page=${page}&pageSize=30`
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
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Admin Audit Logs</h1>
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

export default function AdminAuditLogsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading audit logs...</div>}>
      <AuditLogsInner />
    </Suspense>
  );
}
