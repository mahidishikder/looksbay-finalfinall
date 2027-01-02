"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { sellerApplicationSchema } from "@looksbay/shared";
import { Alert, Button, Card, Input, Label, Textarea, toast } from "@looksbay/ui";
import { apiClient, ApiError } from "@/lib/api-client";
import { useAuth } from "@/app/shared/context/auth-context";
import { sellerKeys } from "@/features/query-keys";
import { LoadingState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface SellerAppData {
  id: string;
  handle: string;
  displayName: string;
  bio: string | null;
  website: string | null;
  portfolioUrl: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  rejectionReason: string | null;
}

type FormValues = z.infer<typeof sellerApplicationSchema>;

export default function SellerApplyPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isLoading: authLoading } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: app, isLoading } = useQuery({
    queryKey: sellerKeys.application(),
    queryFn: () => apiClient<SellerAppData | null>("/api/v1/seller/application"),
    enabled: Boolean(user),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(sellerApplicationSchema),
  });

  useEffect(() => {
    if (app && app.status === "REJECTED") {
      reset({
        handle: app.handle,
        displayName: app.displayName,
        bio: app.bio ?? "",
        website: app.website ?? "",
        portfolioUrl: app.portfolioUrl ?? "",
        acceptAgreement: true,
      });
      return;
    }

    if (!app) {
      try {
        const rawDraft = window.sessionStorage.getItem("looksbay_seller_app_draft");
        if (rawDraft) {
          const parsed = JSON.parse(rawDraft) as Partial<FormValues>;
          if (parsed && parsed.handle && parsed.displayName) {
            reset({
              handle: parsed.handle,
              displayName: parsed.displayName,
              bio: parsed.bio ?? "",
              website: parsed.website ?? "",
              portfolioUrl: parsed.portfolioUrl ?? "",
              acceptAgreement: true,
            });
          }
        }
      } catch {
        // Ignore malformed session draft
      }
    }
  }, [app, reset]);

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await apiClient("/api/v1/seller/application", {
        method: "POST",
        body: JSON.stringify(values),
      });
      try {
        window.sessionStorage.removeItem("looksbay_seller_app_draft");
      } catch {
        // Ignore storage errors
      }
      await queryClient.invalidateQueries({ queryKey: sellerKeys.application() });
      toast.success("Seller application submitted for admin review!");
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : "Failed to submit application");
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="site-container max-w-2xl py-12">
        <LoadingState rows={3} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="site-container max-w-lg py-16 text-center space-y-4">
        <h1 className="text-2xl font-black text-[#1d1d1f]">Sign in to Apply as a Seller</h1>
        <Link href="/login?next=/seller/apply">
          <Button size="lg">Sign In</Button>
        </Link>
      </div>
    );
  }

  if (app?.status === "APPROVED") {
    return (
      <div className="site-container max-w-xl py-16 text-center space-y-4">
        <StatusBadge status="APPROVED" />
        <h1 className="text-3xl font-black text-[#1d1d1f]">Your Seller Account is Approved!</h1>
        <p className="text-sm text-[#59595e]">
          Manage templates, sales, transfers, and payouts in your Seller Panel.
        </p>
        <Button size="lg" onClick={() => router.push("/seller")}>
          Open Seller Panel
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-[82vh] bg-[#f5f5f7] py-12 px-4">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#0077ed]">
            Seller Onboarding
          </p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-[#1d1d1f]">
            Apply to Sell on Looksbay
          </h1>
        </div>

        {!user.emailVerified ? (
          <Alert variant="warning">
            Your email address must be verified before submitting a seller application. Visit{" "}
            <Link href="/verify-email" className="font-bold underline">
              Verify Email
            </Link>
            .
          </Alert>
        ) : null}

        {app?.status === "PENDING" ? (
          <Card className="p-8 space-y-3">
            <StatusBadge status="PENDING" />
            <h2 className="text-xl font-extrabold text-[#1d1d1f]">
              Application Under Review
            </h2>
            <p className="text-sm text-[#59595e]">
              Thanks for applying as <strong>{app.displayName}</strong> (@{app.handle}). Our admin team will review your portfolio shortly.
            </p>
          </Card>
        ) : app?.status === "SUSPENDED" ? (
          <Alert variant="destructive">
            This seller profile has been suspended.
            {app.rejectionReason ? ` Note: ${app.rejectionReason}` : ""}
          </Alert>
        ) : (
          <Card className="p-6 sm:p-8 space-y-5">
            {app?.status === "REJECTED" ? (
              <Alert variant="warning">
                Your previous application was rejected:{" "}
                <strong>{app.rejectionReason || "Please update your portfolio details"}</strong>.
                You may update and reapply below.
              </Alert>
            ) : null}

            {serverError ? <Alert variant="destructive">{serverError}</Alert> : null}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="handle">Public Handle</Label>
                  <Input id="handle" placeholder="studio-nova" {...register("handle")} />
                  {errors.handle ? (
                    <p className="text-xs text-red-600">{errors.handle.message}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="displayName">Studio / Display Name</Label>
                  <Input id="displayName" placeholder="Studio Nova" {...register("displayName")} />
                  {errors.displayName ? (
                    <p className="text-xs text-red-600">{errors.displayName.message}</p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="portfolioUrl">Portfolio URL (https://)</Label>
                <Input
                  id="portfolioUrl"
                  placeholder="https://studionova.com/work"
                  {...register("portfolioUrl")}
                />
                {errors.portfolioUrl ? (
                  <p className="text-xs text-red-600">{errors.portfolioUrl.message}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="website">Website (optional, https://)</Label>
                <Input id="website" placeholder="https://studionova.com" {...register("website")} />
                {errors.website ? (
                  <p className="text-xs text-red-600">{errors.website.message}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bio">Creator Bio</Label>
                <Textarea
                  id="bio"
                  placeholder="Tell buyers about your design specialty and platforms..."
                  {...register("bio")}
                />
                {errors.bio ? (
                  <p className="text-xs text-red-600">{errors.bio.message}</p>
                ) : null}
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#515154] cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[#0077ed]"
                  {...register("acceptAgreement")}
                />
                <span>
                  I accept the{" "}
                  <Link href="/seller-agreement" className="font-semibold text-[#0077ed] hover:underline">
                    Looksbay Seller Agreement
                  </Link>{" "}
                  (20% commission, 14-day hold, $50 min payout).
                </span>
              </label>
              {errors.acceptAgreement ? (
                <p className="text-xs text-red-600">{errors.acceptAgreement.message}</p>
              ) : null}

              <Button type="submit" size="lg" disabled={!user.emailVerified || isSubmitting}>
                {isSubmitting ? "Submitting..." : "Submit Application"}
              </Button>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
