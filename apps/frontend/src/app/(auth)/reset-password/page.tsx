"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lock } from "lucide-react";
import { Alert, Button, Card, Input, Label, toast } from "@looksbay/ui";
import { authClient } from "@/lib/auth-client";

const schema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8),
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
    <div className="min-h-[75vh] flex items-center justify-center bg-[#f5f5f7] px-4 py-14">
      <Card className="w-full max-w-[440px] p-8 shadow-card space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-black text-[#1d1d1f]">Set New Password</h1>
          <p className="mt-2 text-sm text-[#59595e]">
            Choose a strong password for your Looksbay account.
          </p>
        </div>

        {errorMsg ? <Alert variant="destructive">{errorMsg}</Alert> : null}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="password">New Password</Label>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#86868b]" />
              <Input
                id="password"
                type="password"
                placeholder="At least 8 characters"
                className="pl-10"
                {...register("password")}
              />
            </div>
            {errors.password ? (
              <p className="text-xs text-red-600">{errors.password.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#86868b]" />
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Repeat new password"
                className="pl-10"
                {...register("confirmPassword")}
              />
            </div>
            {errors.confirmPassword ? (
              <p className="text-xs text-red-600">{errors.confirmPassword.message}</p>
            ) : null}
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Updating..." : "Update Password"}
          </Button>
        </form>

        <p className="text-center text-xs text-[#59595e]">
          <Link href="/login" className="font-bold text-[#0077ed] hover:underline">
            Back to Sign In
          </Link>
        </p>
      </Card>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-[75vh] bg-[#f5f5f7]" />}>
      <ResetPasswordInner />
    </Suspense>
  );
}
