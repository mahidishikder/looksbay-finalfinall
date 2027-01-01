"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Mail, RotateCcw } from "lucide-react";
import { Alert, Button, Card, toast } from "@looksbay/ui";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/app/shared/context/auth-context";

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

  return (
    <div className="min-h-[75vh] flex items-center justify-center bg-[#f5f5f7] px-4 py-14">
      <Card className="w-full max-w-[460px] p-8 text-center shadow-card space-y-5">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-[#0077ed]/10 text-[#0077ed]">
          {status === "verified" || user?.emailVerified ? (
            <CheckCircle2 size={28} className="text-emerald-600" />
          ) : (
            <Mail size={26} />
          )}
        </div>

        <h1 className="text-2xl font-black text-[#1d1d1f]">
          {status === "verified" || user?.emailVerified
            ? "Email Verified"
            : status === "verifying"
              ? "Verifying your email..."
              : "Verify Your Email Address"}
        </h1>

        {status === "error" && errorMsg ? (
          <Alert variant="destructive">{errorMsg}</Alert>
        ) : null}

        {status === "verified" || user?.emailVerified ? (
          <p className="text-sm text-[#59595e]">
            Your email is confirmed. You can now purchase templates and apply as a seller.
          </p>
        ) : (
          <p className="text-sm text-[#59595e]">
            Email verification is required before checkout or applying as a seller. Check your inbox for the verification link.
          </p>
        )}

        <div className="flex flex-col gap-3">
          {user && !user.emailVerified ? (
            <Button type="button" onClick={handleResend} disabled={resending}>
              <RotateCcw size={15} />
              {resending ? "Sending..." : "Resend Verification Email"}
            </Button>
          ) : null}

          <Link href="/dashboard">
            <Button variant="outline" className="w-full">
              Go to Dashboard
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-[75vh] bg-[#f5f5f7]" />}>
      <VerifyEmailInner />
    </Suspense>
  );
}
