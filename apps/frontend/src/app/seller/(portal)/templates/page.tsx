"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { TEMPLATE_STATUSES, formatCents } from "@looksbay/shared";
import { Button, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta, ApiError } from "@/lib/api-client";
import { sellerKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface SellerTemplateRow {
  id: string;
  title: string;
  slug: string;
  platform: string;
  deliveryType: string;
  priceCents: number;
  status: string;
  salesCount: number;
}

function SellerTemplatesInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const page = Number(searchParams.get("page") || "1");
  const q = searchParams.get("q") || "";
  const sort = searchParams.get("sort") || "updatedAt:desc";
  const status = searchParams.get("status") || "";

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: "20",
    sort,
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
  });

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: sellerKeys.templates({ page, q, sort, status }),
    queryFn: () =>
      apiClientWithMeta<SellerTemplateRow[]>(`/api/v1/seller/templates?${qs.toString()}`),
    placeholderData: keepPreviousData,
  });

  const submitMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient(`/api/v1/seller/templates/${encodeURIComponent(id)}/submit`, {
        method: "POST",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sellerKeys.all });
      toast.success("Template submitted for review");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not submit template");
    },
  });

  const unpublishMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient(`/api/v1/seller/templates/${encodeURIComponent(id)}/unpublish`, {
        method: "POST",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sellerKeys.all });
      toast.success("Template unpublished");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to unpublish");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient(`/api/v1/seller/templates/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sellerKeys.all });
      toast.success("Draft deleted");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Cannot delete template");
    },
  });

  const columns: ColumnDef<SellerTemplateRow, unknown>[] = [
    {
      accessorKey: "title",
      header: "Title",
      enableSorting: false,
      cell: ({ row }) => (
        <Link
          href={`/seller/templates/${row.original.id}`}
          className="font-bold text-[#0077ed] hover:underline"
        >
          {row.original.title}
        </Link>
      ),
    },
    {
      accessorKey: "platform",
      header: "Platform",
      enableSorting: false,
    },
    {
      accessorKey: "priceCents",
      header: "Price",
      cell: ({ row }) => formatCents(row.original.priceCents),
    },
    {
      accessorKey: "salesCount",
      header: "Sales",
    },
    {
      accessorKey: "status",
      header: "Status",
      enableSorting: false,
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => {
        const t = row.original;
        return (
          <div className="flex flex-wrap gap-2">
            <Link href={`/seller/templates/${t.id}`}>
              <Button variant="outline" size="sm">
                Edit
              </Button>
            </Link>
            {(t.status === "DRAFT" || t.status === "REJECTED" || t.status === "UNPUBLISHED") && (
              <Button
                type="button"
                size="sm"
                onClick={() => submitMutation.mutate(t.id)}
              >
                Submit
              </Button>
            )}
            {t.status === "PUBLISHED" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => unpublishMutation.mutate(t.id)}
              >
                Unpublish
              </Button>
            )}
            {t.status === "DRAFT" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-red-600"
                onClick={() => deleteMutation.mutate(t.id)}
              >
                Delete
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
        <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">My Templates</h1>
        <Link href="/seller/templates/new">
          <Button size="sm">
            <Plus size={15} />
            Create Template
          </Button>
        </Link>
      </div>

      <DataTable
        columns={columns}
        data={data?.data ?? []}
        meta={data?.meta}
        isLoading={isLoading}
        isFetching={isFetching}
        searchPlaceholder="Search your templates..."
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
            aria-label="Filter by template status"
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

export default function SellerTemplatesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading templates...</div>}>
      <SellerTemplatesInner />
    </Suspense>
  );
}
