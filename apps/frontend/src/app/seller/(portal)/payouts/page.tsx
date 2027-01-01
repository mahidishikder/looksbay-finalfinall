"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { formatCents } from "@looksbay/shared";
import { Button, Card, Input, Label, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta, ApiError } from "@/lib/api-client";
import { sellerKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState, LoadingState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface BalanceData {
  availableCents: number;
  pendingCents: number;
  lifetimeCents: number;
  minPayoutCents: number;
}

interface PayoutRow {
  id: string;
  amountCents: number;
  status: string;
  reference: string | null;
  note: string | null;
  createdAt: string;
  paidAt: string | null;
}

interface LedgerRow {
  id: string;
  type: string;
  amountCents: number;
  availableAt: string;
  createdAt: string;
}

const payoutColumns: ColumnDef<PayoutRow, unknown>[] = [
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
    accessorKey: "createdAt",
    header: "Requested",
    enableSorting: false,
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(),
  },
];

const ledgerColumns: ColumnDef<LedgerRow, unknown>[] = [
  {
    accessorKey: "type",
    header: "Type",
    enableSorting: false,
    cell: ({ row }) => <StatusBadge status={row.original.type} />,
  },
  {
    accessorKey: "amountCents",
    header: "Amount",
    enableSorting: false,
    cell: ({ row }) => (
      <span
        className={`font-bold ${
          row.original.amountCents >= 0 ? "text-emerald-700" : "text-red-600"
        }`}
      >
        {formatCents(row.original.amountCents)}
      </span>
    ),
  },
  {
    accessorKey: "availableAt",
    header: "Available At",
    enableSorting: false,
    cell: ({ row }) => new Date(row.original.availableAt).toLocaleDateString(),
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    enableSorting: false,
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(),
  },
];

function PayoutsInner() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const page = Number(searchParams.get("page") || "1");
  const [amountUsd, setAmountUsd] = useState("");

  const balanceQuery = useQuery({
    queryKey: sellerKeys.balance(),
    queryFn: () => apiClient<BalanceData>("/api/v1/seller/balance"),
  });

  const payoutsQuery = useQuery({
    queryKey: sellerKeys.payouts({ page }),
    queryFn: () =>
      apiClientWithMeta<PayoutRow[]>(`/api/v1/seller/payouts?page=${page}&pageSize=20`),
    placeholderData: keepPreviousData,
  });

  const ledgerQuery = useQuery({
    queryKey: sellerKeys.ledger({ page }),
    queryFn: () =>
      apiClientWithMeta<LedgerRow[]>(`/api/v1/seller/ledger?page=${page}&pageSize=20`),
    placeholderData: keepPreviousData,
  });

  const requestMutation = useMutation({
    mutationFn: (amountCents: number) =>
      apiClient("/api/v1/seller/payouts", {
        method: "POST",
        body: JSON.stringify({ amountCents }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sellerKeys.all });
      setAmountUsd("");
      toast.success("Payout requested!");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Payout request failed");
    },
  });

  if (balanceQuery.isLoading) return <LoadingState />;
  if (balanceQuery.isError || !balanceQuery.data) {
    return (
      <ErrorState
        message={balanceQuery.error instanceof Error ? balanceQuery.error.message : undefined}
        onRetry={() => balanceQuery.refetch()}
      />
    );
  }

  const bal = balanceQuery.data;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">
        Payouts &amp; Ledger
      </h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase text-[#59595e]">Available to Withdraw</p>
          <p className="mt-2 text-2xl font-black text-emerald-700">
            {formatCents(bal.availableCents)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase text-[#59595e]">Held (14-Day Hold)</p>
          <p className="mt-2 text-2xl font-black text-amber-600">
            {formatCents(bal.pendingCents)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase text-[#59595e]">Lifetime Net Earnings</p>
          <p className="mt-2 text-2xl font-black text-[#1d1d1f]">
            {formatCents(bal.lifetimeCents)}
          </p>
        </Card>
      </div>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[#1d1d1f]">Request Payout</h2>
        <p className="text-xs text-[#59595e]">
          Minimum payout: {formatCents(bal.minPayoutCents)}. Make sure your payout method is saved in Seller Settings.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const cents = Math.round(Number(amountUsd) * 100);
            if (!cents || cents <= 0) return;
            requestMutation.mutate(cents);
          }}
          className="flex flex-wrap items-end gap-3"
        >
          <div className="space-y-1.5">
            <Label htmlFor="payout-amt">Amount (USD)</Label>
            <Input
              id="payout-amt"
              type="number"
              min={bal.minPayoutCents / 100}
              step="0.01"
              value={amountUsd}
              onChange={(e) => setAmountUsd(e.target.value)}
              placeholder={String(bal.minPayoutCents / 100)}
              className="w-44"
            />
          </div>
          <Button
            type="submit"
            disabled={requestMutation.isPending || bal.availableCents < bal.minPayoutCents}
          >
            Request Payout
          </Button>
        </form>
      </Card>

      <div className="space-y-3">
        <h2 className="text-lg font-extrabold text-[#1d1d1f]">Payout History</h2>
        <DataTable
          columns={payoutColumns}
          data={payoutsQuery.data?.data ?? []}
          meta={payoutsQuery.data?.meta}
          isLoading={payoutsQuery.isLoading}
          isFetching={payoutsQuery.isFetching}
          enableSearch={false}
        />
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-extrabold text-[#1d1d1f]">Ledger Entries</h2>
        <DataTable
          columns={ledgerColumns}
          data={ledgerQuery.data?.data ?? []}
          meta={ledgerQuery.data?.meta}
          isLoading={ledgerQuery.isLoading}
          isFetching={ledgerQuery.isFetching}
          enableSearch={false}
        />
      </div>
    </div>
  );
}

export default function SellerPayoutsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading payouts...</div>}>
      <PayoutsInner />
    </Suspense>
  );
}
