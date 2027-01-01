"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Trash2, Upload } from "lucide-react";
import { formatCents } from "@looksbay/shared";
import { Alert, Button, Card, Input, Label, Textarea, toast } from "@looksbay/ui";
import { apiClient, ApiError } from "@/lib/api-client";
import { sellerKeys } from "@/features/query-keys";
import { ErrorState, LoadingState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface SellerTemplateDetail {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  platform: string;
  deliveryType: "DOWNLOAD" | "TRANSFER";
  priceCents: number;
  demoUrl: string | null;
  status: string;
  rejectionReason: string | null;
  viewCount: number;
  salesCount: number;
  ratingAvg: number;
  media: { id: string; url: string; alt: string | null }[];
  versions: { id: string; version: string; status: string; changelog: string | null; createdAt: string }[];
}

export default function SellerEditTemplatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const queryClient = useQueryClient();

  const [titleDraft, setTitle] = useState<string | null>(null);
  const [summaryDraft, setSummary] = useState<string | null>(null);
  const [descriptionDraft, setDescription] = useState<string | null>(null);
  const [priceUsdDraft, setPriceUsd] = useState<string | null>(null);
  const [newVersion, setNewVersion] = useState("1.0.1");
  const [changelog, setChangelog] = useState("");

  const { data: tpl, isLoading, isError, error, refetch } = useQuery({
    queryKey: sellerKeys.template(id),
    queryFn: () =>
      apiClient<SellerTemplateDetail>(`/api/v1/seller/templates/${encodeURIComponent(id)}`),
  });

  const title = titleDraft ?? tpl?.title ?? "";
  const summary = summaryDraft ?? tpl?.summary ?? "";
  const description = descriptionDraft ?? tpl?.description ?? "";
  const priceUsd = priceUsdDraft ?? (tpl ? String(tpl.priceCents / 100) : "0");

  const updateMutation = useMutation({
    mutationFn: () =>
      apiClient<{ queuedForReview: boolean }>(
        `/api/v1/seller/templates/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            title,
            summary,
            description,
            priceCents: Math.round(Number(priceUsd) * 100),
            changelog: changelog || undefined,
          }),
        }
      ),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: sellerKeys.template(id) });
      toast.success(
        res.queuedForReview
          ? "Changes queued in a new version for admin approval"
          : "Template updated"
      );
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Update failed");
    },
  });

  const removeMediaMutation = useMutation({
    mutationFn: (mediaId: string) =>
      apiClient(
        `/api/v1/seller/templates/${encodeURIComponent(id)}/media/${encodeURIComponent(mediaId)}`,
        { method: "DELETE" }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sellerKeys.template(id) });
      toast.success("Image removed");
    },
  });

  const handleUploadNewZip = async (file: File) => {
    try {
      const presign = await apiClient<{ url: string; key: string }>(
        "/api/v1/seller/uploads/presign",
        {
          method: "POST",
          body: JSON.stringify({
            kind: "zip",
            fileName: file.name,
            mime: file.type || "application/zip",
            size: file.size,
          }),
        }
      );
      const putRes = await fetch(presign.url, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/zip" },
        body: file,
      });
      if (!putRes.ok) throw new Error("Upload rejected");

      await apiClient(`/api/v1/seller/templates/${encodeURIComponent(id)}/versions`, {
        method: "POST",
        body: JSON.stringify({
          version: newVersion,
          fileKey: presign.key,
          changelog: changelog || "Version update",
        }),
      });
      queryClient.invalidateQueries({ queryKey: sellerKeys.template(id) });
      toast.success(`Version ${newVersion} uploaded for review`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Version upload failed");
    }
  };

  if (isLoading) return <LoadingState />;
  if (isError || !tpl) {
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
            href="/seller/templates"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0077ed] hover:underline"
          >
            <ArrowLeft size={13} />
            Back to Templates
          </Link>
          <h1 className="mt-1 text-2xl font-black text-[#1d1d1f]">{tpl.title}</h1>
        </div>
        <StatusBadge status={tpl.status} />
      </div>

      {tpl.rejectionReason ? (
        <Alert variant="destructive">
          <strong>Rejection note:</strong> {tpl.rejectionReason}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs text-[#59595e]">Views</p>
          <p className="text-xl font-black">{tpl.viewCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#59595e]">Sales</p>
          <p className="text-xl font-black">{tpl.salesCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#59595e]">Current Price</p>
          <p className="text-xl font-black">{formatCents(tpl.priceCents)}</p>
        </Card>
      </div>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[#1d1d1f]">
          Edit Details {tpl.status === "PUBLISHED" ? "(Creates pending review version)" : ""}
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-title">Title</Label>
              <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-price">Price (USD)</Label>
              <Input
                id="edit-price"
                type="number"
                value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-summary">Summary</Label>
            <Input
              id="edit-summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-desc">Description</Label>
            <Textarea
              id="edit-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </form>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[#1d1d1f]">Preview Media</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {tpl.media.map((m) => (
            <div key={m.id} className="relative overflow-hidden rounded-xl border border-black/10">
              <img src={m.url} alt={m.alt || tpl.title} className="aspect-video w-full object-cover" />
              <button
                type="button"
                onClick={() => removeMediaMutation.mutate(m.id)}
                className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-red-600 shadow"
                aria-label="Remove image"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[#1d1d1f]">Versions</h2>
        {tpl.deliveryType === "DOWNLOAD" ? (
          <div className="flex flex-wrap items-end gap-3 border-b border-black/8 pb-4">
            <div className="space-y-1">
              <Label htmlFor="ver-num">New Version</Label>
              <Input
                id="ver-num"
                value={newVersion}
                onChange={(e) => setNewVersion(e.target.value)}
                className="w-32"
              />
            </div>
            <div className="flex-1 space-y-1">
              <Label htmlFor="ver-log">Changelog</Label>
              <Input
                id="ver-log"
                value={changelog}
                onChange={(e) => setChangelog(e.target.value)}
                placeholder="Bug fixes and layout refinements"
              />
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0077ed] px-5 py-2.5 text-sm font-semibold text-white">
              <Upload size={14} />
              Upload ZIP
              <input
                type="file"
                accept=".zip,application/zip"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadNewZip(f);
                }}
              />
            </label>
          </div>
        ) : null}

        <div className="divide-y divide-black/6">
          {tpl.versions.map((v) => (
            <div key={v.id} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                <strong>v{v.version}</strong>
                {v.changelog ? <span className="ml-2 text-[#59595e]">{v.changelog}</span> : null}
              </div>
              <StatusBadge status={v.status} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
