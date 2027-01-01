"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Button, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta } from "@/lib/api-client";
import { adminKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface AdminReviewRow {
  id: string;
  rating: number;
  comment: string;
  hidden: boolean;
  createdAt: string;
  user: { name: string; email: string };
  template: { title: string };
}

function AdminReviewsInner() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const page = Number(searchParams.get("page") || "1");

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: adminKeys.reviews({ page }),
    queryFn: () =>
      apiClientWithMeta<AdminReviewRow[]>(
        `/api/v1/admin/reviews?page=${page}&pageSize=20`
      ),
    placeholderData: keepPreviousData,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, hidden }: { id: string; hidden: boolean }) =>
      apiClient(`/api/v1/admin/reviews/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ hidden }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
      toast.success("Review visibility updated");
    },
  });

  const columns: ColumnDef<AdminReviewRow, unknown>[] = [
    {
      id: "template",
      header: "Template",
      enableSorting: false,
      cell: ({ row }) => row.original.template.title,
    },
    {
      id: "author",
      header: "Author",
      enableSorting: false,
      cell: ({ row }) => row.original.user.email,
    },
    {
      accessorKey: "rating",
      header: "Rating",
      enableSorting: false,
      cell: ({ row }) => `${row.original.rating}/5`,
    },
    { accessorKey: "comment", header: "Comment", enableSorting: false },
    {
      accessorKey: "hidden",
      header: "Visibility",
      enableSorting: false,
      cell: ({ row }) => (
        <StatusBadge status={row.original.hidden ? "SUSPENDED" : "PUBLISHED"} />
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
              hidden: !row.original.hidden,
            })
          }
        >
          {row.original.hidden ? "Restore" : "Hide"}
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
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Reviews Moderation</h1>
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

export default function AdminReviewsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading reviews...</div>}>
      <AdminReviewsInner />
    </Suspense>
  );
}
