"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { AuthDarkInput, AuthSplitShell } from "@/components/auth-split-shell";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: z.infer<typeof schema>) => {
    setErrorMsg(null);
    const res = await authClient.requestPasswordReset({
      email: values.email,
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (res.error) {
      setErrorMsg(res.error.message || "Unable to send reset link");
      return;
    }
    setSent(true);
  };

  return (
    <AuthSplitShell
      title="Reset Password"
      subtitle="Enter your account email and we will send a password reset link."
    >
      {errorMsg ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
        >
          {errorMsg}
        </div>
      ) : null}

      {sent ? (
        <div className="rounded-lg border border-[#4fd1c5]/30 bg-[#4fd1c5]/10 px-4 py-3 text-xs text-[#fafafa]">
          If an account exists for that email, a password reset link has been sent.
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-xs font-medium text-[#d4d4d8]">
              Email Address
            </label>
            <AuthDarkInput
              id="email"
              type="email"
              placeholder="name@company.com"
              icon={<Mail className="h-4 w-4" />}
              {...register("email")}
            />
            {errors.email ? (
              <p className="text-xs text-red-400">{errors.email.message}</p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="h-10 w-full rounded-lg bg-[#e5e5e5] px-4 text-sm font-semibold text-[#171717] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Sending link..." : "Send Reset Link"}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-xs text-[#a1a1a1]">
        <Link href="/login" className="font-semibold text-[#fafafa] hover:underline">
          Back to Sign in
        </Link>
      </p>
    </AuthSplitShell>
  );
}
