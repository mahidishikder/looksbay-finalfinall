"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Trash2 } from "lucide-react";
import { Button, Card, Input, Label, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta, ApiError } from "@/lib/api-client";
import { adminKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  _count: { templates: number };
}

function CategoriesInner() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const page = Number(searchParams.get("page") || "1");

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sortOrder, setSortOrder] = useState("10");

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: adminKeys.categories({ page }),
    queryFn: () =>
      apiClientWithMeta<CategoryRow[]>(
        `/api/v1/admin/categories?page=${page}&pageSize=50`
      ),
    placeholderData: keepPreviousData,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiClient("/api/v1/admin/categories", {
        method: "POST",
        body: JSON.stringify({
          name,
          slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          sortOrder: Number(sortOrder || "0"),
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
      setName("");
      setSlug("");
      toast.success("Category created");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to create category");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient(`/api/v1/admin/categories/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
      toast.success("Category deleted");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not delete category");
    },
  });

  const columns: ColumnDef<CategoryRow, unknown>[] = [
    { accessorKey: "name", header: "Name", enableSorting: false },
    {
      accessorKey: "slug",
      header: "Slug",
      enableSorting: false,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.slug}</span>,
    },
    { accessorKey: "sortOrder", header: "Order", enableSorting: false },
    {
      id: "templates",
      header: "Templates",
      enableSorting: false,
      cell: ({ row }) => row.original._count.templates,
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Delete category"
          disabled={row.original._count.templates > 0}
          onClick={() => deleteMutation.mutate(row.original.id)}
        >
          <Trash2 size={15} className="text-red-600" />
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
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Categories</h1>

      <Card className="p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="grid grid-cols-1 gap-4 sm:grid-cols-4 items-end"
        >
          <div className="space-y-1.5">
            <Label htmlFor="cat-name">Category Name</Label>
            <Input
              id="cat-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Portfolio"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cat-slug">Slug</Label>
            <Input
              id="cat-slug"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="portfolio"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cat-sort">Sort Order</Label>
            <Input
              id="cat-sort"
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={createMutation.isPending}>
            Add Category
          </Button>
        </form>
      </Card>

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

export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading categories...</div>}>
      <CategoriesInner />
    </Suspense>
  );
}
