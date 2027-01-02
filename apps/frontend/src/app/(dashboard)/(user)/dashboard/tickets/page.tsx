"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { Button, Card, Input, Label, Textarea, toast } from "@looksbay/ui";
import { apiClient, apiClientWithMeta, ApiError } from "@/lib/api-client";
import { buyerKeys } from "@/features/query-keys";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface TicketRow {
  id: string;
  subject: string;
  status: string;
  updatedAt: string;
  template: { id: string; title: string } | null;
  _count: { messages: number };
}

const columns: ColumnDef<TicketRow, unknown>[] = [
  {
    accessorKey: "subject",
    header: "Subject",
    enableSorting: false,
    cell: ({ row }) => (
      <Link
        href={`/dashboard/tickets/${row.original.id}`}
        className="font-bold text-[#0077ed] hover:underline"
      >
        {row.original.subject}
      </Link>
    ),
  },
  {
    id: "template",
    header: "Template",
    enableSorting: false,
    cell: ({ row }) => row.original.template?.title || "General Support",
  },
  {
    accessorKey: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    id: "messages",
    header: "Messages",
    enableSorting: false,
    cell: ({ row }) => row.original._count.messages,
  },
  {
    accessorKey: "updatedAt",
    header: "Updated",
    enableSorting: false,
    cell: ({ row }) => new Date(row.original.updatedAt).toLocaleDateString(),
  },
];

function TicketsInner() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const page = Number(searchParams.get("page") || "1");
  const q = searchParams.get("q") || "";

  const [showNew, setShowNew] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: "20",
    ...(q ? { q } : {}),
  });

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: buyerKeys.tickets({ page, q }),
    queryFn: () => apiClientWithMeta<TicketRow[]>(`/api/v1/tickets?${qs.toString()}`),
    placeholderData: keepPreviousData,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiClient("/api/v1/tickets", {
        method: "POST",
        body: JSON.stringify({ subject, body }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: buyerKeys.all });
      setShowNew(false);
      setSubject("");
      setBody("");
      toast.success("Support ticket opened");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not create ticket");
    },
  });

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
        <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Support Tickets</h1>
        <Button type="button" size="sm" onClick={() => setShowNew((v) => !v)}>
          <Plus size={15} />
          New Ticket
        </Button>
      </div>

      {showNew ? (
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-extrabold text-[#1d1d1f]">Open a Support Ticket</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="t-subject">Subject</Label>
              <Input
                id="t-subject"
                required
                minLength={3}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="How can we help?"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-body">Message</Label>
              <Textarea
                id="t-body"
                required
                minLength={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Describe your question or order number..."
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={createMutation.isPending}>
                Submit Ticket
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
        searchPlaceholder="Search tickets..."
      />
    </div>
  );
}

export default function BuyerTicketsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading tickets...</div>}>
      <TicketsInner />
    </Suspense>
  );
}
