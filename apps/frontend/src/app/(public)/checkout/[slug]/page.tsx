"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Lock, Tag } from "lucide-react";
import { formatCents } from "@looksbay/shared";
import { Alert, Badge, Button, Card, Input, Label, Skeleton, toast } from "@looksbay/ui";
import { apiClient, ApiError } from "@/lib/api-client";
import { useAuth } from "@/app/shared/context/auth-context";
import { authClient } from "@/lib/auth-client";
import type { PublicTemplateDetail } from "@/features/catalog/types";

interface QuoteData {
  templateId: string;
  templateTitle: string;
  templateSlug: string;
  deliveryType: "DOWNLOAD" | "TRANSFER";
  couponCode: string | null;
  priceCents: number;
  discountCents: number;
  totalCents: number;
}

export default function CheckoutPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();

  const [template, setTemplate] = useState<PublicTemplateDetail | null>(null);
  const [quote, setQuote] = useState<QuoteData | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | undefined>(undefined);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadTemplate() {
      await Promise.resolve();
      if (!active) return;
      setLoading(true);
      try {
        const tpl = await apiClient<PublicTemplateDetail>(
          `/api/v1/templates/${encodeURIComponent(slug)}`
        );
        if (!active) return;
        setTemplate(tpl);
      } catch (err) {
        if (!active) return;
        setErrorMsg(err instanceof ApiError ? err.message : "Template not found");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadTemplate();
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!template || !user) return;
    let active = true;
    apiClient<QuoteData>("/api/v1/checkout/quote", {
      method: "POST",
      body: JSON.stringify({
        templateId: template.id,
        ...(appliedCoupon ? { couponCode: appliedCoupon } : {}),
      }),
    })
      .then((q) => {
        if (!active) return;
        setCouponError(null);
        setQuote(q);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.code === "COUPON_INVALID") {
          setCouponError(err.message);
          setAppliedCoupon(undefined);
        } else if (err instanceof ApiError) {
          setErrorMsg(err.message);
        }
      });
    return () => {
      active = false;
    };
  }, [template, user, appliedCoupon]);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = couponInput.trim().toUpperCase();
    setCouponError(null);
    setAppliedCoupon(cleaned || undefined);
  };

  const handleCheckout = async () => {
    if (!template || !acceptTerms) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await apiClient<{
        orderId: string;
        checkoutUrl: string;
        status: string;
      }>("/api/v1/checkout", {
        method: "POST",
        body: JSON.stringify({
          templateId: template.id,
          ...(appliedCoupon ? { couponCode: appliedCoupon } : {}),
          acceptTerms: true,
        }),
      });

      if (res.checkoutUrl.startsWith("http")) {
        const parsed = new URL(res.checkoutUrl);
        if (parsed.origin === window.location.origin) {
          router.push(`${parsed.pathname}${parsed.search}`);
          return;
        }
        window.location.href = res.checkoutUrl;
      } else {
        router.push(res.checkoutUrl);
      }
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Failed to start checkout");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerify = async () => {
    if (!user?.email) return;
    const res = await authClient.sendVerificationEmail({
      email: user.email,
      callbackURL: "/verify-email",
    });
    if (res.error) {
      toast.error(res.error.message || "Could not send verification email");
    } else {
      toast.success("Verification email sent!");
    }
  };

  if (loading || authLoading) {
    return (
      <div className="site-container max-w-3xl py-12 space-y-4">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="site-container max-w-xl py-16 text-center space-y-4">
        <h1 className="text-2xl font-black text-[#1d1d1f]">Sign in to Complete Checkout</h1>
        <p className="text-sm text-[#59595e]">
          You need an account so we can attach your license key and downloads.
        </p>
        <Link href={`/login?next=${encodeURIComponent(`/checkout/${slug}`)}`}>
          <Button size="lg">Sign In to Continue</Button>
        </Link>
      </div>
    );
  }

  if (!template) {
    return (
      <div className="site-container max-w-xl py-16">
        <Alert variant="destructive">{errorMsg || "Template could not be loaded"}</Alert>
      </div>
    );
  }

  const displayPrice = quote?.priceCents ?? template.priceCents;
  const displayDiscount = quote?.discountCents ?? 0;
  const displayTotal = quote?.totalCents ?? template.priceCents;

  return (
    <div className="min-h-[80vh] bg-[#f5f5f7] py-12 px-4">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#0077ed]">Checkout</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-[#1d1d1f]">
            Complete Your Purchase
          </h1>
        </div>

        {!user.emailVerified ? (
          <Alert variant="warning" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>Please verify your email address ({user.email}) before purchasing.</span>
            <Button type="button" size="sm" variant="outline" onClick={handleResendVerify}>
              Resend Verification
            </Button>
          </Alert>
        ) : null}

        {errorMsg ? <Alert variant="destructive">{errorMsg}</Alert> : null}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <Card className="p-6 space-y-5 md:col-span-7">
            <div className="flex gap-4">
              <img
                src={template.media[0]?.url || "/images/service-templates.jpg"}
                alt={template.title}
                className="h-20 w-28 rounded-xl object-cover border border-black/8"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{template.platform}</Badge>
                  <Badge variant="outline">{template.deliveryType}</Badge>
                </div>
                <h2 className="text-lg font-extrabold text-[#1d1d1f]">{template.title}</h2>
                <p className="text-xs text-[#59595e]">By {template.seller.displayName}</p>
              </div>
            </div>

            <form onSubmit={handleApplyCoupon} className="space-y-2 border-t border-black/8 pt-4">
              <Label htmlFor="coupon">Promo / Coupon Code</Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#86868b]" />
                  <Input
                    id="coupon"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="e.g. WELCOME20"
                    className="pl-9 uppercase"
                  />
                </div>
                <Button type="submit" variant="outline">
                  Apply
                </Button>
              </div>
              {couponError ? <p className="text-xs text-red-600">{couponError}</p> : null}
              {quote?.couponCode ? (
                <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 size={14} />
                  Coupon {quote.couponCode} applied!
                </p>
              ) : null}
            </form>

            <div className="border-t border-black/8 pt-4">
              <label className="flex items-start gap-3 cursor-pointer text-xs leading-relaxed text-[#515154]">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 size-4 rounded border-black/25 accent-[#0077ed]"
                />
                <span>
                  I agree to the{" "}
                  <Link href="/terms" className="font-semibold text-[#0077ed] hover:underline">
                    Terms of Service
                  </Link>
                  ,{" "}
                  <Link href="/license" className="font-semibold text-[#0077ed] hover:underline">
                    Single Commercial License
                  </Link>
                  , and{" "}
                  <Link href="/refund-policy" className="font-semibold text-[#0077ed] hover:underline">
                    Refund Policy
                  </Link>
                  .
                </span>
              </label>
            </div>
          </Card>

          <Card className="p-6 space-y-5 md:col-span-5 h-fit">
            <h3 className="text-base font-extrabold text-[#1d1d1f]">Order Summary</h3>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-[#59595e]">
                <span>Template price</span>
                <span>{formatCents(displayPrice)}</span>
              </div>
              {displayDiscount > 0 ? (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Discount</span>
                  <span>-{formatCents(displayDiscount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-black/8 pt-3 text-base font-extrabold text-[#1d1d1f]">
                <span>Total (USD)</span>
                <span>{displayTotal === 0 ? "Free" : formatCents(displayTotal)}</span>
              </div>
            </div>

            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={!acceptTerms || !user.emailVerified || submitting}
              onClick={handleCheckout}
            >
              {submitting ? "Starting checkout..." : displayTotal === 0 ? "Claim Free License" : "Continue to Payment"}
              <ArrowRight size={16} />
            </Button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#59595e]">
              <Lock size={12} />
              Totals verified on server · Instant license issuance
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
