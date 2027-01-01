"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Send } from "lucide-react";
import { Button, Card, Textarea, toast } from "@looksbay/ui";
import { apiClient, ApiError } from "@/lib/api-client";
import { buyerKeys } from "@/features/query-keys";
import { ErrorState, LoadingState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface TicketDetail {
  id: string;
  subject: string;
  status: "OPEN" | "ANSWERED" | "CLOSED";
  createdAt: string;
  template: { id: string; title: string; slug: string } | null;
  messages: {
    id: string;
    body: string;
    createdAt: string;
    author: { id: string; name: string; role: string };
  }[];
}

export default function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const [replyText, setReplyText] = useState("");

  const { data: ticket, isLoading, isError, error, refetch } = useQuery({
    queryKey: buyerKeys.ticket(id),
    queryFn: () => apiClient<TicketDetail>(`/api/v1/tickets/${encodeURIComponent(id)}`),
  });

  const replyMutation = useMutation({
    mutationFn: (body: string) =>
      apiClient(`/api/v1/tickets/${encodeURIComponent(id)}/messages`, {
        method: "POST",
        body: JSON.stringify({ body }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: buyerKeys.ticket(id) });
      setReplyText("");
      toast.success("Reply sent");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to send reply");
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status: "OPEN" | "CLOSED") =>
      apiClient(`/api/v1/tickets/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: buyerKeys.ticket(id) });
      toast.success("Ticket status updated");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not update status");
    },
  });

  if (isLoading) return <LoadingState />;
  if (isError || !ticket) {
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
        <div>
          <Link
            href="/dashboard/tickets"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0077ed] hover:underline"
          >
            <ArrowLeft size={13} />
            Back to Tickets
          </Link>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-[#1d1d1f]">
            {ticket.subject}
          </h1>
          {ticket.template ? (
            <p className="text-xs text-[#59595e]">Template: {ticket.template.title}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={ticket.status} />
          {ticket.status === "CLOSED" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => statusMutation.mutate("OPEN")}
            >
              Reopen Ticket
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => statusMutation.mutate("CLOSED")}
            >
              Close Ticket
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {ticket.messages.map((msg) => (
          <Card key={msg.id} className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <strong className="text-sm text-[#1d1d1f]">{msg.author.name}</strong>
                <StatusBadge status={msg.author.role} />
              </div>
              <span className="text-[#59595e]">
                {new Date(msg.createdAt).toLocaleString()}
              </span>
            </div>
            <p className="whitespace-pre-line text-sm text-[#515154]">{msg.body}</p>
          </Card>
        ))}
      </div>

      {ticket.status !== "CLOSED" ? (
        <Card className="p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!replyText.trim()) return;
              replyMutation.mutate(replyText);
            }}
            className="space-y-3"
          >
            <Textarea
              required
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write your reply..."
            />
            <Button type="submit" disabled={replyMutation.isPending}>
              <Send size={14} />
              {replyMutation.isPending ? "Sending..." : "Send Reply"}
            </Button>
          </form>
        </Card>
      ) : null}
    </div>
  );
}
