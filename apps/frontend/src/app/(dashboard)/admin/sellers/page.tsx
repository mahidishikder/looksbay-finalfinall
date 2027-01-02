"use client";

import { Suspense, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { SELLER_STATUSES } from "@looksbay/shared";
import { Button, Input, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta, ApiError } from "@/lib/api-client";
import { adminKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface AdminSellerRow {
  id: string;
  handle: string;
  displayName: string;
  portfolioUrl: string | null;
  status: string;
  user: { name: string; email: string };
  _count: { templates: number };
}

function AdminSellersInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const page = Number(searchParams.get("page") || "1");
  const q = searchParams.get("q") || "";
  const status = searchParams.get("status") || "";
  const [reason, setReason] = useState("Portfolio did not meet quality guidelines");

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: "20",
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
  });

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: adminKeys.sellers({ page, q, status }),
    queryFn: () =>
      apiClientWithMeta<AdminSellerRow[]>(`/api/v1/admin/sellers?${qs.toString()}`),
    placeholderData: keepPreviousData,
  });

  const actMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "approve" | "reject" | "suspend" }) =>
      apiClient(`/api/v1/admin/sellers/${encodeURIComponent(id)}/${action}`, {
        method: "POST",
        body: action === "approve" ? JSON.stringify({}) : JSON.stringify({ reason }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
      toast.success("Seller updated");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Action failed");
    },
  });

  const columns: ColumnDef<AdminSellerRow, unknown>[] = [
    {
      accessorKey: "displayName",
      header: "Seller",
      enableSorting: false,
      cell: ({ row }) => (
        <div>
          <p className="font-bold text-[#1d1d1f]">
            {row.original.displayName} (@{row.original.handle})
          </p>
          <p className="text-xs text-[#59595e]">{row.original.user.email}</p>
        </div>
      ),
    },
    {
      id: "portfolio",
      header: "Portfolio",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.portfolioUrl ? (
          <a
            href={row.original.portfolioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-[#0077ed] hover:underline"
          >
            View Portfolio
          </a>
        ) : (
          "—"
        ),
    },
    {
      id: "templates",
      header: "Templates",
      enableSorting: false,
      cell: ({ row }) => row.original._count.templates,
    },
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
      cell: ({ row }) => {
        const s = row.original;
        return (
          <div className="flex flex-wrap gap-2">
            {(s.status === "PENDING" || s.status === "SUSPENDED") && (
              <Button
                type="button"
                size="sm"
                onClick={() => actMutation.mutate({ id: s.id, action: "approve" })}
              >
                Approve
              </Button>
            )}
            {s.status === "PENDING" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => actMutation.mutate({ id: s.id, action: "reject" })}
              >
                Reject
              </Button>
            )}
            {s.status === "APPROVED" && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => actMutation.mutate({ id: s.id, action: "suspend" })}
              >
                Suspend
              </Button>
            )}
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">
          Sellers &amp; Applications
        </h1>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#59595e]">Rejection / suspension reason:</span>
          <Input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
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
        searchPlaceholder="Search handle, name, or email..."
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
            aria-label="Filter sellers by status"
            className="h-10 rounded-xl border border-input bg-card px-3 text-sm text-foreground"
          >
            <option value="">All Statuses</option>
            {SELLER_STATUSES.map((s) => (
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

export default function AdminSellersPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading sellers...</div>}>
      <AdminSellersInner />
    </Suspense>
  );
}
