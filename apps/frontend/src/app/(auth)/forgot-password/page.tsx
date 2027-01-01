"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail } from "lucide-react";
import { Alert, Button, Card, Input, Label } from "@looksbay/ui";
import { authClient } from "@/lib/auth-client";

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
    <div className="min-h-[75vh] flex items-center justify-center bg-[#f5f5f7] px-4 py-14">
      <Card className="w-full max-w-[440px] p-8 shadow-card space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-black text-[#1d1d1f]">Reset Password</h1>
          <p className="mt-2 text-sm text-[#59595e]">
            Enter your account email and we will send a password reset link.
          </p>
        </div>

        {errorMsg ? <Alert variant="destructive">{errorMsg}</Alert> : null}
        {sent ? (
          <Alert variant="success">
            If an account exists for that email, a password reset link has been sent.
          </Alert>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#86868b]" />
                <Input
                  id="email"
                  type="email"
                  placeholder="name@company.com"
                  className="pl-10"
                  {...register("email")}
                />
              </div>
              {errors.email ? (
                <p className="text-xs text-red-600">{errors.email.message}</p>
              ) : null}
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Sending link..." : "Send Reset Link"}
            </Button>
          </form>
        )}

        <p className="text-center text-xs text-[#59595e]">
          <Link href="/login" className="font-bold text-[#0077ed] hover:underline">
            Back to Sign In
          </Link>
        </p>
      </Card>
    </div>
  );
}
