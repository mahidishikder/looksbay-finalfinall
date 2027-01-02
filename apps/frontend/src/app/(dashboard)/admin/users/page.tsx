"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Button, Input, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta, ApiError } from "@/lib/api-client";
import { adminKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  banned: boolean;
  banReason: string | null;
  createdAt: string;
  _count: { orders: number };
}

function AdminUsersInner() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const page = Number(searchParams.get("page") || "1");
  const q = searchParams.get("q") || "";
  const [banReason, setBanReason] = useState("Policy violation");

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: "20",
    ...(q ? { q } : {}),
  });

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: adminKeys.users({ page, q }),
    queryFn: () => apiClientWithMeta<AdminUserRow[]>(`/api/v1/admin/users?${qs.toString()}`),
    placeholderData: keepPreviousData,
  });

  const banMutation = useMutation({
    mutationFn: ({ id, ban }: { id: string; ban: boolean }) =>
      apiClient(`/api/v1/admin/users/${encodeURIComponent(id)}/${ban ? "ban" : "unban"}`, {
        method: "POST",
        body: ban ? JSON.stringify({ reason: banReason }) : JSON.stringify({}),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.users({ page, q }) });
      toast.success("User status updated");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Action failed");
    },
  });

  const columns: ColumnDef<AdminUserRow, unknown>[] = [
    {
      accessorKey: "name",
      header: "User",
      enableSorting: false,
      cell: ({ row }) => (
        <div>
          <p className="font-bold text-[#1d1d1f]">{row.original.name}</p>
          <p className="text-xs text-[#59595e]">{row.original.email}</p>
        </div>
      ),
    },
    {
      accessorKey: "role",
      header: "Role",
      enableSorting: false,
      cell: ({ row }) => <StatusBadge status={row.original.role} />,
    },
    {
      id: "orders",
      header: "Orders",
      enableSorting: false,
      cell: ({ row }) => row.original._count.orders,
    },
    {
      id: "status",
      header: "Account",
      enableSorting: false,
      cell: ({ row }) => (
        <StatusBadge status={row.original.banned ? "SUSPENDED" : "APPROVED"} />
      ),
    },
    {
      id: "actions",
      header: "Moderation",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.role === "ADMIN" ? (
          <span className="text-xs text-[#59595e]">Protected</span>
        ) : row.original.banned ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => banMutation.mutate({ id: row.original.id, ban: false })}
          >
            Unban
          </Button>
        ) : (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => banMutation.mutate({ id: row.original.id, ban: true })}
          >
            Ban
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Users</h1>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#59595e]">Default ban reason:</span>
          <Input
            value={banReason}
            onChange={(e) => setBanReason(e.target.value)}
            className="h-8 w-52 text-xs"
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={data?.data ?? []}
        meta={data?.meta}
        isLoading={isLoading}
        isFetching={isFetching}
        searchPlaceholder="Search name or email..."
      />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading users...</div>}>
      <AdminUsersInner />
    </Suspense>
  );
}
