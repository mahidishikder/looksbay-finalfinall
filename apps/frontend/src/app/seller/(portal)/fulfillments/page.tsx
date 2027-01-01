"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Button, Input, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta, ApiError } from "@/lib/api-client";
import { sellerKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface FulfillmentRow {
  id: string;
  status: "AWAITING_BUYER" | "AWAITING_SELLER" | "DELIVERED";
  buyerEmail: string | null;
  note: string | null;
  deliveredAt: string | null;
  order: {
    id: string;
    number: string;
    buyer: { name: string };
    template: { title: string; platform: string };
  };
}

function FulfillmentsInner() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const page = Number(searchParams.get("page") || "1");
  const [notes, setNotes] = useState<Record<string, string>>({});

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: sellerKeys.fulfillments({ page }),
    queryFn: () =>
      apiClientWithMeta<FulfillmentRow[]>(
        `/api/v1/seller/fulfillments?page=${page}&pageSize=20`
      ),
    placeholderData: keepPreviousData,
  });

  const deliverMutation = useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) =>
      apiClient(`/api/v1/seller/fulfillments/${encodeURIComponent(id)}/deliver`, {
        method: "POST",
        body: JSON.stringify({ note }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sellerKeys.all });
      toast.success("Transfer marked as delivered!");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not mark delivered");
    },
  });

  const columns: ColumnDef<FulfillmentRow, unknown>[] = [
    {
      id: "order",
      header: "Order #",
      enableSorting: false,
      cell: ({ row }) => row.original.order.number,
    },
    {
      id: "template",
      header: "Template",
      enableSorting: false,
      cell: ({ row }) =>
        `${row.original.order.template.title} (${row.original.order.template.platform})`,
    },
    {
      accessorKey: "buyerEmail",
      header: "Buyer Target Email",
      enableSorting: false,
      cell: ({ row }) => row.original.buyerEmail || "Waiting for buyer",
    },
    {
      accessorKey: "status",
      header: "Status",
      enableSorting: false,
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: "Deliver",
      enableSorting: false,
      cell: ({ row }) => {
        const f = row.original;
        if (f.status === "DELIVERED") {
          return <span className="text-xs text-emerald-700 font-semibold">Completed</span>;
        }
        if (f.status === "AWAITING_BUYER") {
          return <span className="text-xs text-[#59595e]">Awaiting buyer email</span>;
        }
        return (
          <div className="flex items-center gap-2">
            <Input
              placeholder="Optional transfer note"
              value={notes[f.id] ?? ""}
              onChange={(e) => setNotes((p) => ({ ...p, [f.id]: e.target.value }))}
              className="h-8 w-44 text-xs"
            />
            <Button
              type="button"
              size="sm"
              disabled={deliverMutation.isPending}
              onClick={() =>
                deliverMutation.mutate({
                  id: f.id,
                  note: notes[f.id]?.trim() || undefined,
                })
              }
            >
              Mark Delivered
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
      <div>
        <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">
          Hosted Transfer Fulfillments
        </h1>
        <p className="mt-1 text-sm text-[#59595e]">
          Duplicate or invite buyers on Squarespace, Wix, or Webflow and mark transfers delivered.
        </p>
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

export default function SellerFulfillmentsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading fulfillments...</div>}>
      <FulfillmentsInner />
    </Suspense>
  );
}
