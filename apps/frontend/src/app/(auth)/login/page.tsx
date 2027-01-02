"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lock, Mail } from "lucide-react";
import { toast } from "@looksbay/ui";
import { authClient } from "@/lib/auth-client";
import {
  AuthDarkInput,
  AuthDarkPasswordInput,
  AuthGoogleButton,
  AuthSplitShell,
} from "@/components/auth-split-shell";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type LoginValues = z.infer<typeof loginSchema>;

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const [serverError, setServerError] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(true);
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);
    const res = await authClient.signIn.email({
      email: values.email,
      password: values.password,
      rememberMe,
    });
    if (res.error) {
      setServerError(res.error.message || "Invalid email or password");
      return;
    }
    toast.success("Signed in successfully");
    router.push(nextPath.startsWith("/") ? nextPath : "/dashboard");
    router.refresh();
  };

  const handleGoogleSignIn = async () => {
    setServerError(null);
    setGoogleLoading(true);
    const res = await authClient.signIn.social({
      provider: "google",
      callbackURL: nextPath.startsWith("/") ? nextPath : "/dashboard",
    });
    if (res.error) {
      setServerError(res.error.message || "Google sign-in is not configured in this environment");
      setGoogleLoading(false);
    }
  };

  return (
    <AuthSplitShell title="Welcome Back" subtitle="Sign in to continue.">
      {serverError ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
        >
          {serverError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-xs font-medium text-[#d4d4d8]">
            Email Address
          </label>
          <AuthDarkInput
            id="email"
            type="email"
            placeholder="Enter your email address"
            icon={<Mail className="h-4 w-4" />}
            {...register("email")}
          />
          {errors.email ? (
            <p className="text-xs text-red-400">{errors.email.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-xs font-medium text-[#d4d4d8]">
            Password
          </label>
          <AuthDarkPasswordInput
            id="password"
            placeholder="Enter your password"
            icon={<Lock className="h-4 w-4" />}
            {...register("password")}
          />
          {errors.password ? (
            <p className="text-xs text-red-400">{errors.password.message}</p>
          ) : null}
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 text-[#d4d4d8]">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="size-4 rounded border border-white/20 bg-[#141414] accent-[#e5e5e5]"
            />
            <span>Remember me</span>
          </label>
          <Link
            href="/forgot-password"
            className="font-medium text-[#a1a1a1] hover:text-[#fafafa] transition-colors"
          >
            Forgot Password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="h-10 w-full rounded-lg bg-[#e5e5e5] px-4 text-sm font-semibold text-[#171717] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-xs text-[#737373]">Or continue with</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <AuthGoogleButton loading={googleLoading} onClick={handleGoogleSignIn} />

      <p className="mt-6 text-center text-xs text-[#a1a1a1]">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="font-semibold text-[#fafafa] hover:underline">
          Create an account
        </Link>
      </p>
    </AuthSplitShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a0a]" />}>
      <LoginInner />
    </Suspense>
  );
}
