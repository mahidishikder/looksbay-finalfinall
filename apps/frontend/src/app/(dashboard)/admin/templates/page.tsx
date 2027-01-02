"use client";

import { Suspense, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { TEMPLATE_STATUSES, formatCents } from "@looksbay/shared";
import { Button, Input, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta, ApiError } from "@/lib/api-client";
import { adminKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface AdminTemplateRow {
  id: string;
  title: string;
  slug: string;
  platform: string;
  deliveryType: string;
  priceCents: number;
  status: string;
  isFeatured: boolean;
  seller: { handle: string; displayName: string };
  versions: { id: string; version: string; status: string }[];
}

function AdminTemplatesInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const page = Number(searchParams.get("page") || "1");
  const q = searchParams.get("q") || "";
  const status = searchParams.get("status") || "";
  const [reason, setReason] = useState("Needs design or documentation improvements");

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: "20",
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
  });

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: adminKeys.templates({ page, q, status }),
    queryFn: () =>
      apiClientWithMeta<AdminTemplateRow[]>(`/api/v1/admin/templates?${qs.toString()}`),
    placeholderData: keepPreviousData,
  });

  const moderateMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "approve" | "reject" | "suspend" }) =>
      apiClient(`/api/v1/admin/templates/${encodeURIComponent(id)}/${action}`, {
        method: "POST",
        body: action === "approve" ? JSON.stringify({}) : JSON.stringify({ reason }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
      toast.success("Template status updated");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Moderation failed");
    },
  });

  const featureMutation = useMutation({
    mutationFn: ({ id, isFeatured }: { id: string; isFeatured: boolean }) =>
      apiClient(`/api/v1/admin/templates/${encodeURIComponent(id)}/feature`, {
        method: "PATCH",
        body: JSON.stringify({ isFeatured }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
      toast.success("Featured flag updated");
    },
  });

  const versionMutation = useMutation({
    mutationFn: ({ versionId, action }: { versionId: string; action: "approve" | "reject" }) =>
      apiClient(`/api/v1/admin/versions/${encodeURIComponent(versionId)}/${action}`, {
        method: "POST",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
      toast.success("Version decision saved");
    },
  });

  const columns: ColumnDef<AdminTemplateRow, unknown>[] = [
    {
      accessorKey: "title",
      header: "Template",
      enableSorting: false,
      cell: ({ row }) => (
        <div>
          <p className="font-bold text-[#1d1d1f]">{row.original.title}</p>
          <p className="text-xs text-[#59595e]">
            {row.original.platform} · {row.original.seller.displayName}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "priceCents",
      header: "Price",
      enableSorting: false,
      cell: ({ row }) => formatCents(row.original.priceCents),
    },
    {
      accessorKey: "status",
      header: "Status",
      enableSorting: false,
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: "featured",
      header: "Featured",
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          type="button"
          variant={row.original.isFeatured ? "default" : "outline"}
          size="sm"
          onClick={() =>
            featureMutation.mutate({
              id: row.original.id,
              isFeatured: !row.original.isFeatured,
            })
          }
        >
          {row.original.isFeatured ? "Featured" : "Feature"}
        </Button>
      ),
    },
    {
      id: "actions",
      header: "Review Actions",
      enableSorting: false,
      cell: ({ row }) => {
        const t = row.original;
        const pendingVersion = t.versions.find((v) => v.status === "PENDING_REVIEW");
        return (
          <div className="flex flex-wrap gap-2">
            {t.status === "PENDING_REVIEW" && (
              <>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => moderateMutation.mutate({ id: t.id, action: "approve" })}
                >
                  Approve
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => moderateMutation.mutate({ id: t.id, action: "reject" })}
                >
                  Reject
                </Button>
              </>
            )}
            {t.status === "PUBLISHED" && pendingVersion ? (
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  versionMutation.mutate({ versionId: pendingVersion.id, action: "approve" })
                }
              >
                Approve v{pendingVersion.version}
              </Button>
            ) : null}
            {t.status !== "SUSPENDED" && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => moderateMutation.mutate({ id: t.id, action: "suspend" })}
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
        <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Templates Queue</h1>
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
        searchPlaceholder="Search templates or sellers..."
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
            aria-label="Filter templates by status"
            className="h-10 rounded-xl border border-input bg-card px-3 text-sm text-foreground"
          >
            <option value="">All Statuses</option>
            {TEMPLATE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        }
      />
    </div>
  );
}

export default function AdminTemplatesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading templates queue...</div>}>
      <AdminTemplatesInner />
    </Suspense>
  );
}
