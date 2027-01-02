"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { registerAdminSchema, type RegisterAdminInput } from "@looksbay/shared";
import { toast } from "@looksbay/ui";
import { apiClient, ApiError } from "@/lib/api-client";
import { useAuth } from "@/app/shared/context/auth-context";
import {
  AuthDarkInput,
  AuthDarkPasswordInput,
  AuthSplitShell,
} from "@/components/auth-split-shell";

export default function RegisterAdminPage() {
  const router = useRouter();
  const { refreshSession } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterAdminInput>({
    resolver: zodResolver(registerAdminSchema),
  });

  const onSubmit = async (values: RegisterAdminInput) => {
    setServerError(null);
    try {
      await apiClient<{ user: { id: string; role: string } }>(
        "/api/v1/auth/register-admin",
        {
          method: "POST",
          body: JSON.stringify(values),
        }
      );
      await refreshSession();
      toast.success("Admin account created and verified!");
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : "Failed to register admin account"
      );
    }
  };

  return (
    <AuthSplitShell
      title="Admin Registration"
      subtitle="Authorized Looksbay operations onboarding with server-verified invite key."
      activeRegisterRole="admin"
    >
      <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-[#4fd1c5]/25 bg-[#4fd1c5]/10 px-3.5 py-2.5 text-xs text-[#a1a1a1]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4fd1c5]" />
        <span>
          Admin privileges require a valid server-configured{" "}
          <code className="font-mono text-[#fafafa]">ADMIN_INVITE_CODE</code>. All admin registrations are audit logged.
        </span>
      </div>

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
            placeholder="Operations Admin"
            icon={<User className="h-4 w-4" />}
            {...register("name")}
          />
          {errors.name ? (
            <p className="text-xs text-red-400">{errors.name.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-xs font-medium text-[#d4d4d8]">
            Work Email Address
          </label>
          <AuthDarkInput
            id="email"
            type="email"
            placeholder="admin@looksbay.com"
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

        <div className="space-y-1.5">
          <label htmlFor="inviteCode" className="block text-xs font-medium text-[#d4d4d8]">
            Admin Invite Key
          </label>
          <AuthDarkPasswordInput
            id="inviteCode"
            placeholder="Enter server invite key"
            icon={<KeyRound className="h-4 w-4" />}
            {...register("inviteCode")}
          />
          {errors.inviteCode ? (
            <p className="text-xs text-red-400">{errors.inviteCode.message}</p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="h-10 w-full rounded-lg bg-[#e5e5e5] px-4 text-sm font-semibold text-[#171717] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? "Verifying & Creating Admin..." : "Create Admin Account"}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-[#a1a1a1]">
        Already an administrator?{" "}
        <Link href="/login?next=/admin" className="font-semibold text-[#fafafa] hover:underline">
          Sign in to Admin Console
        </Link>
      </p>
    </AuthSplitShell>
  );
}
