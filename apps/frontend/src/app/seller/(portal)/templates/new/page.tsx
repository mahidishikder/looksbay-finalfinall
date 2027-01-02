"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Upload } from "lucide-react";
import {
  DELIVERY_TYPES,
  PLATFORMS,
  formatCents,
  type DeliveryType,
  type Platform,
} from "@looksbay/shared";
import { Alert, Button, Card, Input, Label, Textarea, toast } from "@looksbay/ui";
import { apiClient, ApiError } from "@/lib/api-client";
import { categoryKeys } from "@/features/query-keys";
import type { PublicCategory } from "@/features/catalog/types";

export default function NewTemplateWizardPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Step 1 & 2 state
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [platform, setPlatform] = useState<Platform>("SQUARESPACE");
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("TRANSFER");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [featuresText, setFeaturesText] = useState("Mobile responsive\nSEO structured headings");
  const [tagsText, setTagsText] = useState("modern, clean");
  const [priceUsd, setPriceUsd] = useState("180");
  const [compareUsd, setCompareUsd] = useState("");

  // Step 3 & 4 state
  const [uploadedMediaCount, setUploadedMediaCount] = useState(0);
  const [uploadedZipKey, setUploadedZipKey] = useState<string | null>(null);
  const [versionStr, setVersionStr] = useState("1.0.0");

  const { data: categories = [] } = useQuery({
    queryKey: categoryKeys.list(),
    queryFn: () => apiClient<PublicCategory[]>("/api/v1/categories?pageSize=100"),
  });

  const handleSaveDraft = async () => {
    setErrorMsg(null);
    const chosenCat = categoryId || categories[0]?.id;
    if (!chosenCat) {
      setErrorMsg("No category available.");
      return;
    }

    const priceCents = Math.round(Number(priceUsd || "0") * 100);
    const compareAtCents = compareUsd ? Math.round(Number(compareUsd) * 100) : null;

    setBusy(true);
    try {
      const payload = {
        title,
        categoryId: chosenCat,
        summary,
        description,
        platform,
        deliveryType,
        priceCents,
        compareAtCents,
        demoUrl: demoUrl.trim() || null,
        tags: tagsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        features: featuresText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (!templateId) {
        const created = await apiClient<{ id: string }>("/api/v1/seller/templates", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setTemplateId(created.id);
      } else {
        await apiClient(`/api/v1/seller/templates/${encodeURIComponent(templateId)}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      }
      toast.success("Draft saved");
      setStep(3);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Failed to save draft");
    } finally {
      setBusy(false);
    }
  };

  const handleUploadImage = async (file: File) => {
    if (!templateId) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const presign = await apiClient<{ url: string; key: string }>(
        "/api/v1/seller/uploads/presign",
        {
          method: "POST",
          body: JSON.stringify({
            kind: "image",
            fileName: file.name,
            mime: file.type,
            size: file.size,
          }),
        }
      );

      const uploadRes = await fetch(presign.url, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!uploadRes.ok) throw new Error("Image upload failed");

      await apiClient(`/api/v1/seller/templates/${encodeURIComponent(templateId)}/media`, {
        method: "POST",
        body: JSON.stringify({ key: presign.key, alt: title }),
      });

      setUploadedMediaCount((c) => c + 1);
      toast.success("Preview image uploaded");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setBusy(false);
    }
  };

  const handleUploadZip = async (file: File) => {
    if (!templateId) return;
    setBusy(true);
    setErrorMsg(null);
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

      const uploadRes = await fetch(presign.url, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/zip" },
        body: file,
      });
      if (!uploadRes.ok) throw new Error("ZIP upload failed or rejected by security scan");

      await apiClient(`/api/v1/seller/templates/${encodeURIComponent(templateId)}/versions`, {
        method: "POST",
        body: JSON.stringify({
          version: versionStr,
          fileKey: presign.key,
          changelog: "Initial release",
        }),
      });

      setUploadedZipKey(presign.key);
      toast.success(`Version ${versionStr} uploaded & verified`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "ZIP upload failed");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitForReview = async () => {
    if (!templateId) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await apiClient(`/api/v1/seller/templates/${encodeURIComponent(templateId)}/submit`, {
        method: "POST",
      });
      toast.success("Template submitted for admin review!");
      router.push("/seller/templates");
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Submission failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">
          New Template Wizard
        </h1>
        <p className="mt-1 text-sm text-[#59595e]">Step {step} of 5</p>
      </div>

      {errorMsg ? <Alert variant="destructive">{errorMsg}</Alert> : null}

      <Card className="p-6 sm:p-8 space-y-5">
        {step === 1 ? (
          <>
            <h2 className="text-lg font-extrabold text-[#1d1d1f]">1. Template Details</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tpl-title">Title</Label>
                <Input
                  id="tpl-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Minimal Agency Pro"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tpl-cat">Category</Label>
                <select
                  id="tpl-cat"
                  value={categoryId || categories[0]?.id || ""}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tpl-platform">Platform</Label>
                <select
                  id="tpl-platform"
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as Platform)}
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tpl-delivery">Delivery Type</Label>
                <select
                  id="tpl-delivery"
                  value={deliveryType}
                  onChange={(e) => setDeliveryType(e.target.value as DeliveryType)}
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground"
                >
                  {DELIVERY_TYPES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tpl-summary">Short Summary</Label>
              <Input
                id="tpl-summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="High-converting editorial layout for creative teams"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tpl-desc">Full Description (min 30 chars)</Label>
              <Textarea
                id="tpl-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe included pages, architecture, and setup flow..."
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tpl-demo">Live Demo URL (https://)</Label>
                <Input
                  id="tpl-demo"
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  placeholder="https://demo.example.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tpl-tags">Tags (comma-separated)</Label>
                <Input
                  id="tpl-tags"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tpl-features">Key Features (one per line)</Label>
              <Textarea
                id="tpl-features"
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
              />
            </div>
            <div className="flex justify-end">
              <Button type="button" onClick={() => setStep(2)}>
                Next: Pricing
              </Button>
            </div>
          </>
        ) : step === 2 ? (
          <>
            <h2 className="text-lg font-extrabold text-[#1d1d1f]">2. Pricing (USD)</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tpl-price">Price (USD)</Label>
                <Input
                  id="tpl-price"
                  type="number"
                  min={0}
                  step="1"
                  value={priceUsd}
                  onChange={(e) => setPriceUsd(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tpl-compare">Compare-At Price (optional USD)</Label>
                <Input
                  id="tpl-compare"
                  type="number"
                  min={0}
                  step="1"
                  value={compareUsd}
                  onChange={(e) => setCompareUsd(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button type="button" disabled={busy} onClick={handleSaveDraft}>
                {busy ? "Saving draft..." : "Save Draft & Continue"}
              </Button>
            </div>
          </>
        ) : step === 3 ? (
          <>
            <h2 className="text-lg font-extrabold text-[#1d1d1f]">3. Upload Preview Images</h2>
            <p className="text-sm text-[#59595e]">
              Upload JPEG, PNG, or WebP screenshots (max 5 MB, SVG not permitted).
            </p>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-black/15 p-8 text-center hover:border-[#0077ed]">
              <Upload size={24} className="mb-2 text-[#0077ed]" />
              <span className="text-sm font-semibold text-[#1d1d1f]">
                Click to upload preview image
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={busy}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadImage(f);
                }}
              />
            </label>
            <p className="text-xs font-semibold text-[#1d1d1f]">
              Uploaded images: {uploadedMediaCount}
            </p>
            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button
                type="button"
                disabled={uploadedMediaCount === 0}
                onClick={() => setStep(4)}
              >
                Next: Delivery Bundle
              </Button>
            </div>
          </>
        ) : step === 4 ? (
          <>
            <h2 className="text-lg font-extrabold text-[#1d1d1f]">
              4. {deliveryType === "DOWNLOAD" ? "Upload ZIP Archive" : "Hosted Transfer Setup"}
            </h2>
            {deliveryType === "DOWNLOAD" ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="ver-str">Version</Label>
                  <Input
                    id="ver-str"
                    value={versionStr}
                    onChange={(e) => setVersionStr(e.target.value)}
                    placeholder="1.0.0"
                  />
                </div>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-black/15 p-8 text-center hover:border-[#0077ed]">
                  <Upload size={24} className="mb-2 text-[#0077ed]" />
                  <span className="text-sm font-semibold text-[#1d1d1f]">
                    Upload template .ZIP (max 200 MB)
                  </span>
                  <input
                    type="file"
                    accept=".zip,application/zip"
                    className="hidden"
                    disabled={busy}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadZip(f);
                    }}
                  />
                </label>
                {uploadedZipKey ? (
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 size={14} />
                    ZIP uploaded and scanned cleanly!
                  </p>
                ) : null}
              </div>
            ) : (
              <Alert>
                Transfer templates do not require a ZIP file. After a buyer purchases and submits their {platform} account email, you will duplicate/transfer the site from your Fulfillments queue.
              </Alert>
            )}
            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(3)}>
                Back
              </Button>
              <Button
                type="button"
                disabled={deliveryType === "DOWNLOAD" && !uploadedZipKey}
                onClick={() => setStep(5)}
              >
                Next: Review &amp; Submit
              </Button>
            </div>
          </>
        ) : (
          <>
            <h2 className="text-lg font-extrabold text-[#1d1d1f]">5. Review &amp; Submit</h2>
            <div className="rounded-xl bg-[#f5f5f7] p-4 space-y-1.5 text-sm">
              <p><strong>Title:</strong> {title}</p>
              <p><strong>Platform:</strong> {platform} ({deliveryType})</p>
              <p><strong>Price:</strong> {formatCents(Math.round(Number(priceUsd || "0") * 100))}</p>
              <p><strong>Preview Images:</strong> {uploadedMediaCount}</p>
            </div>
            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(4)}>
                Back
              </Button>
              <Button type="button" disabled={busy} onClick={handleSubmitForReview}>
                {busy ? "Submitting..." : "Submit for Admin Review"}
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
