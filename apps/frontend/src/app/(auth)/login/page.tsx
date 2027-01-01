"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { Alert, Button, Card, Input, Label, toast } from "@looksbay/ui";
import { authClient } from "@/lib/auth-client";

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
    <div className="min-h-[82vh] flex items-center justify-center bg-[#f5f5f7] px-4 py-14">
      <Card className="w-full max-w-[460px] p-8 sm:p-10 shadow-card">
        <div className="mb-7 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-[#0077ed]">
            Looksbay Marketplace
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-black tracking-tight text-[#1d1d1f]">
            Sign In to Your Account
          </h1>
          <p className="mt-2 text-sm text-[#59595e]">
            Access purchases, downloads, seller tools, and support tickets.
          </p>
        </div>

        {serverError ? (
          <Alert variant="destructive" className="mb-5">
            {serverError}
          </Alert>
        ) : null}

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

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link href="/forgot-password" className="text-xs font-semibold text-[#0077ed] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#86868b]" />
              <Input
                id="password"
                type="password"
                placeholder="Enter password"
                className="pl-10"
                {...register("password")}
              />
            </div>
            {errors.password ? (
              <p className="text-xs text-red-600">{errors.password.message}</p>
            ) : null}
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Sign In"}
            <ArrowRight size={16} />
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-black/10" />
          <span className="text-xs text-[#59595e]">or</span>
          <div className="h-px flex-1 bg-black/10" />
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full"
          disabled={googleLoading}
          onClick={handleGoogleSignIn}
        >
          {googleLoading ? "Connecting..." : "Continue with Google"}
        </Button>

        <p className="mt-6 text-center text-xs text-[#59595e]">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="font-bold text-[#0077ed] hover:underline">
            Create Account
          </Link>
        </p>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[80vh] bg-[#f5f5f7]" />}>
      <LoginInner />
    </Suspense>
  );
}
