"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lock } from "lucide-react";
import { toast } from "@looksbay/ui";
import { authClient } from "@/lib/auth-client";
import { AuthDarkPasswordInput, AuthSplitShell } from "@/components/auth-split-shell";

const schema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Password must be at least 8 characters"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

function ResetPasswordInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: z.infer<typeof schema>) => {
    setErrorMsg(null);
    if (!token) {
      setErrorMsg("Missing reset token. Please request a new password reset link.");
      return;
    }

    const res = await authClient.resetPassword({
      newPassword: values.password,
      token,
    });
    if (res.error) {
      setErrorMsg(res.error.message || "Unable to reset password");
      return;
    }

    toast.success("Password updated! You can now sign in.");
    router.push("/login");
  };

  return (
    <AuthSplitShell
      title="Set New Password"
      subtitle="Choose a strong password for your Looksbay account."
    >
      {errorMsg ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
        >
          {errorMsg}
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-xs font-medium text-[#d4d4d8]">
            New Password
          </label>
          <AuthDarkPasswordInput
            id="password"
            placeholder="At least 8 characters"
            icon={<Lock className="h-4 w-4" />}
            {...register("password")}
          />
          {errors.password ? (
            <p className="text-xs text-red-400">{errors.password.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="confirmPassword" className="block text-xs font-medium text-[#d4d4d8]">
            Confirm Password
          </label>
          <AuthDarkPasswordInput
            id="confirmPassword"
            placeholder="Repeat new password"
            icon={<Lock className="h-4 w-4" />}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword ? (
            <p className="text-xs text-red-400">{errors.confirmPassword.message}</p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="h-10 w-full rounded-lg bg-[#e5e5e5] px-4 text-sm font-semibold text-[#171717] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? "Updating..." : "Update Password"}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-[#a1a1a1]">
        <Link href="/login" className="font-semibold text-[#fafafa] hover:underline">
          Back to Sign in
        </Link>
      </p>
    </AuthSplitShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a0a]" />}>
      <ResetPasswordInner />
    </Suspense>
  );
}
