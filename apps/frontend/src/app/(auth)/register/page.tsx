"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, Mail, User } from "lucide-react";
import { registerUserSchema, type RegisterUserInput } from "@looksbay/shared";
import { toast } from "@looksbay/ui";
import { authClient } from "@/lib/auth-client";
import {
  AuthDarkInput,
  AuthDarkPasswordInput,
  AuthGoogleButton,
  AuthSplitShell,
} from "@/components/auth-split-shell";

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterUserInput>({
    resolver: zodResolver(registerUserSchema),
  });

  const onSubmit = async (values: RegisterUserInput) => {
    setServerError(null);
    const res = await authClient.signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
      callbackURL: "/verify-email",
    });
    if (res.error) {
      setServerError(res.error.message || "Failed to create account");
      return;
    }
    toast.success("Account created! Please check your email to verify your address.");
    router.push("/dashboard");
    router.refresh();
  };

  const handleGoogleSignUp = async () => {
    setServerError(null);
    setGoogleLoading(true);
    const res = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/dashboard",
    });
    if (res.error) {
      setServerError(res.error.message || "Google sign-in is not configured in this environment");
      setGoogleLoading(false);
    }
  };

  return (
    <AuthSplitShell
      title="Create Account"
      subtitle="Join Looksbay to purchase templates, download kits, and manage licenses."
      activeRegisterRole="user"
    >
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
          <label htmlFor="name" className="block text-xs font-medium text-[#d4d4d8]">
            Full Name
          </label>
          <AuthDarkInput
            id="name"
            type="text"
            placeholder="Alex Morgan"
            icon={<User className="h-4 w-4" />}
            {...register("name")}
          />
          {errors.name ? (
            <p className="text-xs text-red-400">{errors.name.message}</p>
          ) : null}
        </div>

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

        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-xs font-medium text-[#d4d4d8]">
            Password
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

        <button
          type="submit"
          disabled={isSubmitting}
          className="h-10 w-full rounded-lg bg-[#e5e5e5] px-4 text-sm font-semibold text-[#171717] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? "Creating account..." : "Create Account"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-xs text-[#737373]">Or continue with</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <AuthGoogleButton loading={googleLoading} onClick={handleGoogleSignUp} />

      <div className="mt-6 space-y-2 text-center text-xs text-[#a1a1a1]">
        <p>
          Want to sell your templates?{" "}
          <Link href="/register/seller" className="font-semibold text-[#4fd1c5] hover:underline">
            Register as Seller
          </Link>
        </p>
        <p>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#fafafa] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthSplitShell>
  );
}
