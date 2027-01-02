"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { formatCents } from "@looksbay/shared";
import { Button, Card, Input, Label, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta, ApiError } from "@/lib/api-client";
import { sellerKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface CouponRow {
  id: string;
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  active: boolean;
}

function CouponsInner() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const page = Number(searchParams.get("page") || "1");

  const [showNew, setShowNew] = useState(false);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [valueInput, setValueInput] = useState("20");
  const [maxUses, setMaxUses] = useState("");

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: sellerKeys.coupons({ page }),
    queryFn: () =>
      apiClientWithMeta<CouponRow[]>(`/api/v1/seller/coupons?page=${page}&pageSize=20`),
    placeholderData: keepPreviousData,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiClient("/api/v1/seller/coupons", {
        method: "POST",
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          type,
          value:
            type === "PERCENT"
              ? Math.round(Number(valueInput))
              : Math.round(Number(valueInput) * 100),
          maxUses: maxUses ? Number(maxUses) : null,
          active: true,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sellerKeys.coupons({ page }) });
      setShowNew(false);
      setCode("");
      toast.success("Coupon created");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to create coupon");
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      apiClient(`/api/v1/seller/coupons/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ active }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sellerKeys.coupons({ page }) });
      toast.success("Coupon updated");
    },
  });

  const columns: ColumnDef<CouponRow, unknown>[] = [
    {
      accessorKey: "code",
      header: "Code",
      enableSorting: false,
      cell: ({ row }) => <span className="font-mono font-bold">{row.original.code}</span>,
    },
    {
      id: "discount",
      header: "Discount",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.type === "PERCENT"
          ? `${row.original.value}%`
          : formatCents(row.original.value),
    },
    {
      id: "usage",
      header: "Uses",
      enableSorting: false,
      cell: ({ row }) =>
        `${row.original.usedCount} / ${row.original.maxUses ?? "Unlimited"}`,
    },
    {
      accessorKey: "active",
      header: "Status",
      enableSorting: false,
      cell: ({ row }) => (
        <StatusBadge status={row.original.active ? "PUBLISHED" : "UNPUBLISHED"} />
      ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            toggleMutation.mutate({
              id: row.original.id,
              active: !row.original.active,
            })
          }
        >
          {row.original.active ? "Disable" : "Enable"}
        </Button>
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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Coupons</h1>
        <Button type="button" size="sm" onClick={() => setShowNew((v) => !v)}>
          <Plus size={15} />
          New Coupon
        </Button>
      </div>

      {showNew ? (
        <Card className="p-6 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-4 items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="c-code">Code</Label>
              <Input
                id="c-code"
                required
                placeholder="LAUNCH25"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="uppercase"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-type">Type</Label>
              <select
                id="c-type"
                value={type}
                onChange={(e) => setType(e.target.value as "PERCENT" | "FIXED")}
                className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground"
              >
                <option value="PERCENT">Percent (%)</option>
                <option value="FIXED">Fixed (USD $)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-val">{type === "PERCENT" ? "Percent" : "Amount ($)"}</Label>
              <Input
                id="c-val"
                type="number"
                required
                min={1}
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-max">Max Uses (optional)</Label>
              <Input
                id="c-max"
                type="number"
                min={1}
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
              />
            </div>
            <div className="sm:col-span-4 flex gap-2">
              <Button type="submit" disabled={createMutation.isPending}>
                Create Coupon
              </Button>
              <Button type="button" variant="ghost" onClick={() => setShowNew(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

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

export default function SellerCouponsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading coupons...</div>}>
      <CouponsInner />
    </Suspense>
  );
}
