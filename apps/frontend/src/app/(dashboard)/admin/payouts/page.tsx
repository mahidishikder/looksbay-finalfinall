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

interface AdminPayoutRow {
  id: string;
  amountCents: number;
  status: string;
  reference: string | null;
  note: string | null;
  createdAt: string;
  seller: {
    id: string;
    handle: string;
    displayName: string;
    user: { email: string };
  };
}

function AdminPayoutsInner() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const page = Number(searchParams.get("page") || "1");
  const [references, setReferences] = useState<Record<string, string>>({});

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: adminKeys.payouts({ page }),
    queryFn: () =>
      apiClientWithMeta<AdminPayoutRow[]>(
        `/api/v1/admin/payouts?page=${page}&pageSize=20`
      ),
    placeholderData: keepPreviousData,
  });

  const actionMutation = useMutation({
    mutationFn: ({
      id,
      action,
      reference,
    }: {
      id: string;
      action: "approve" | "mark-paid" | "reject";
      reference?: string;
    }) =>
      apiClient(`/api/v1/admin/payouts/${encodeURIComponent(id)}/${action}`, {
        method: "POST",
        body:
          action === "mark-paid"
            ? JSON.stringify({ reference: reference || `TX-${Date.now()}` })
            : action === "reject"
              ? JSON.stringify({ reason: reference || "Rejected by admin" })
              : JSON.stringify({}),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
      toast.success("Payout updated");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Action failed");
    },
  });

  const columns: ColumnDef<AdminPayoutRow, unknown>[] = [
    {
      id: "seller",
      header: "Seller",
      enableSorting: false,
      cell: ({ row }) => (
        <div>
          <p className="font-bold">{row.original.seller.displayName}</p>
          <p className="text-xs text-[#59595e]">{row.original.seller.user.email}</p>
        </div>
      ),
    },
    {
      accessorKey: "amountCents",
      header: "Amount",
      enableSorting: false,
      cell: ({ row }) => <strong>{formatCents(row.original.amountCents)}</strong>,
    },
    {
      accessorKey: "status",
      header: "Status",
      enableSorting: false,
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      accessorKey: "reference",
      header: "Reference / Note",
      enableSorting: false,
      cell: ({ row }) => row.original.reference || row.original.note || "—",
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => {
        const p = row.original;
        if (p.status === "PAID" || p.status === "REJECTED") {
          return <span className="text-xs text-[#59595e]">Finalized</span>;
        }
        return (
          <div className="flex flex-wrap items-center gap-2">
            {p.status === "REQUESTED" && (
              <Button
                type="button"
                size="sm"
                onClick={() => actionMutation.mutate({ id: p.id, action: "approve" })}
              >
                Approve
              </Button>
            )}
            {p.status === "APPROVED" && (
              <>
                <Input
                  placeholder="Transfer ref #"
                  value={references[p.id] ?? ""}
                  onChange={(e) => setReferences((r) => ({ ...r, [p.id]: e.target.value }))}
                  className="h-8 w-36 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    actionMutation.mutate({
                      id: p.id,
                      action: "mark-paid",
                      reference: references[p.id],
                    })
                  }
                >
                  Mark Paid
                </Button>
              </>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                actionMutation.mutate({
                  id: p.id,
                  action: "reject",
                  reference: references[p.id] || "Payout rejected by admin",
                })
              }
            >
              Reject
            </Button>
          </div>
        );
      },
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
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Payout Queue</h1>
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

export default function AdminPayoutsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading payouts...</div>}>
      <AdminPayoutsInner />
    </Suspense>
  );
}
