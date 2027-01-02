"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { formatCents } from "@looksbay/shared";
import { Button, Input, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta, ApiError } from "@/lib/api-client";
import { adminKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface AdminRefundRow {
  id: string;
  reason: string;
  status: string;
  adminNote: string | null;
  createdAt: string;
  order: {
    id: string;
    number: string;
    totalCents: number;
    buyer: { name: string; email: string };
    template: { title: string };
  };
}

function AdminRefundsInner() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const page = Number(searchParams.get("page") || "1");
  const [note, setNote] = useState("Processed by marketplace admin");

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: adminKeys.refunds({ page }),
    queryFn: () =>
      apiClientWithMeta<AdminRefundRow[]>(
        `/api/v1/admin/refunds?page=${page}&pageSize=20`
      ),
    placeholderData: keepPreviousData,
  });

  const decideMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "approve" | "reject" }) =>
      apiClient(`/api/v1/admin/refunds/${encodeURIComponent(id)}/${action}`, {
        method: "POST",
        body:
          action === "approve"
            ? JSON.stringify({ note })
            : JSON.stringify({ reason: note || "Refund request denied" }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
      toast.success("Refund decision applied");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Action failed");
    },
  });

  const columns: ColumnDef<AdminRefundRow, unknown>[] = [
    {
      id: "order",
      header: "Order",
      enableSorting: false,
      cell: ({ row }) => (
        <div>
          <p className="font-mono text-xs font-bold">{row.original.order.number}</p>
          <p className="text-xs text-[#59595e]">{row.original.order.template.title}</p>
        </div>
      ),
    },
    {
      id: "buyer",
      header: "Buyer",
      enableSorting: false,
      cell: ({ row }) => row.original.order.buyer.email,
    },
    {
      id: "amount",
      header: "Amount",
      enableSorting: false,
      cell: ({ row }) => formatCents(row.original.order.totalCents),
    },
    { accessorKey: "reason", header: "Reason", enableSorting: false },
    {
      accessorKey: "status",
      header: "Status",
      enableSorting: false,
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: "Decision",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status === "REQUESTED" ? (
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => decideMutation.mutate({ id: row.original.id, action: "approve" })}
            >
              Approve
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => decideMutation.mutate({ id: row.original.id, action: "reject" })}
            >
              Reject
            </Button>
          </div>
        ) : (
          <span className="text-xs text-[#59595e]">{row.original.adminNote || "Resolved"}</span>
        ),
    },
  ];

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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Refund Requests</h1>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#59595e]">Admin decision note:</span>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="h-8 w-64 text-xs"
          />
        </div>
      </div>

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

export default function AdminRefundsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading refunds...</div>}>
      <AdminRefundsInner />
    </Suspense>
  );
}
