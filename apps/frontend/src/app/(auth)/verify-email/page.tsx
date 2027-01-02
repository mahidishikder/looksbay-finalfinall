"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Mail, RotateCcw } from "lucide-react";
import { toast } from "@looksbay/ui";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/app/shared/context/auth-context";
import { AuthSplitShell } from "@/components/auth-split-shell";

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const { user, refreshSession } = useAuth();
  const [status, setStatus] = useState<"idle" | "verifying" | "verified" | "error">(
    token ? "verifying" : "idle"
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    authClient
      .verifyEmail({ query: { token } })
      .then(async (res) => {
        if (!active) return;
        if (res.error) {
          setStatus("error");
          setErrorMsg(res.error.message || "Verification link is invalid or expired.");
        } else {
          setStatus("verified");
          await refreshSession();
        }
      })
      .catch(() => {
        if (!active) return;
        setStatus("error");
        setErrorMsg("Unable to verify email.");
      });
    return () => {
      active = false;
    };
  }, [token, refreshSession]);

  const handleResend = async () => {
    if (!user?.email) return;
    setResending(true);
    const res = await authClient.sendVerificationEmail({
      email: user.email,
      callbackURL: "/verify-email",
    });
    setResending(false);
    if (res.error) {
      toast.error(res.error.message || "Failed to send verification email");
    } else {
      toast.success("Verification email sent! Check your inbox.");
    }
  };

  const verified = status === "verified" || Boolean(user?.emailVerified);

  return (
    <AuthSplitShell
      title={
        verified
          ? "Email Verified"
          : status === "verifying"
            ? "Verifying your email..."
            : "Verify Your Email Address"
      }
      subtitle={
        verified
          ? "Your email is confirmed. You can now purchase templates and apply as a seller."
          : "Email verification is required before checkout or applying as a seller. Check your inbox for the verification link."
      }
    >
      <div className="mb-6 flex justify-center">
        <div className="grid size-14 place-items-center rounded-full border border-white/10 bg-[#141414]">
          {verified ? (
            <CheckCircle2 className="h-7 w-7 text-[#4fd1c5]" />
          ) : (
            <Mail className="h-6 w-6 text-[#e5e5e5]" />
          )}
        </div>
      </div>

      {status === "error" && errorMsg ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-center text-xs text-red-300"
        >
          {errorMsg}
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        {user && !user.emailVerified ? (
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#e5e5e5] px-4 text-sm font-semibold text-[#171717] transition-colors hover:bg-white disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{resending ? "Sending..." : "Resend Verification Email"}</span>
          </button>
        ) : null}

        <Link
          href="/seller/apply"
          prefetch={false}
          className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-white/10 bg-[#141414] px-4 text-sm font-medium text-[#fafafa] transition-colors hover:bg-[#1f1f1f]"
        >
          Continue to Seller Application
        </Link>

        <Link
          href="/dashboard"
          className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-white/10 bg-[#141414] px-4 text-sm font-medium text-[#a1a1a1] transition-colors hover:text-[#fafafa]"
        >
          Go to Dashboard
        </Link>
      </div>
    </AuthSplitShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a0a]" />}>
      <VerifyEmailInner />
    </Suspense>
  );
}
