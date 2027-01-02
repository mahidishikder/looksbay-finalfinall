"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AtSign, Globe, Link2, Lock, Mail, Store, User } from "lucide-react";
import {
  registerSellerAccountSchema,
  type RegisterSellerAccountInput,
} from "@looksbay/shared";
import { toast } from "@looksbay/ui";
import { authClient } from "@/lib/auth-client";
import {
  AuthDarkInput,
  AuthDarkPasswordInput,
  AuthSplitShell,
} from "@/components/auth-split-shell";

const SELLER_DRAFT_STORAGE_KEY = "looksbay_seller_app_draft";

export default function RegisterSellerPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterSellerAccountInput>({
    resolver: zodResolver(registerSellerAccountSchema),
  });

  const onSubmit = async (values: RegisterSellerAccountInput) => {
    setServerError(null);

    const signUpRes = await authClient.signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
      callbackURL: "/verify-email",
    });

    if (signUpRes.error) {
      setServerError(signUpRes.error.message || "Failed to create seller account");
      return;
    }

    try {
      window.sessionStorage.setItem(
        SELLER_DRAFT_STORAGE_KEY,
        JSON.stringify({
          handle: values.handle,
          displayName: values.displayName,
          portfolioUrl: values.portfolioUrl,
          website: values.website ?? "",
          bio: values.bio,
          acceptAgreement: true,
        })
      );
    } catch {
      // Optional draft storage
    }

    toast.success(
      "Account created! Verify your email address to submit your seller application."
    );
    router.replace("/seller/apply");
    router.refresh();
  };

  return (
    <AuthSplitShell
      title="Creator Registration"
      subtitle="Create your Looksbay account and prepare your studio profile for admin review."
      activeRegisterRole="seller"
      maxWidthClass="max-w-[460px]"
    >
      <div className="mb-4 rounded-lg border border-white/10 bg-[#141414] px-3.5 py-2.5 text-xs text-[#a1a1a1]">
        Per Looksbay Marketplace policy, email verification and admin portfolio approval are required before publishing templates.
      </div>

      {serverError ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
        >
          {serverError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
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
              <p className="text-[11px] text-red-400">{errors.name.message}</p>
            ) : null}
          </div>

          <div className="space-y-1">
            <label htmlFor="email" className="block text-xs font-medium text-[#d4d4d8]">
              Email Address
            </label>
            <AuthDarkInput
              id="email"
              type="email"
              placeholder="studio@company.com"
              icon={<Mail className="h-4 w-4" />}
              {...register("email")}
            />
            {errors.email ? (
              <p className="text-[11px] text-red-400">{errors.email.message}</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1">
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
            <p className="text-[11px] text-red-400">{errors.password.message}</p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="displayName" className="block text-xs font-medium text-[#d4d4d8]">
              Studio / Store Name
            </label>
            <AuthDarkInput
              id="displayName"
              type="text"
              placeholder="Studio Nova"
              icon={<Store className="h-4 w-4" />}
              {...register("displayName")}
            />
            {errors.displayName ? (
              <p className="text-[11px] text-red-400">{errors.displayName.message}</p>
            ) : null}
          </div>

          <div className="space-y-1">
            <label htmlFor="handle" className="block text-xs font-medium text-[#d4d4d8]">
              Public Handle
            </label>
            <AuthDarkInput
              id="handle"
              type="text"
              placeholder="studio-nova"
              icon={<AtSign className="h-4 w-4" />}
              {...register("handle")}
            />
            {errors.handle ? (
              <p className="text-[11px] text-red-400">{errors.handle.message}</p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="portfolioUrl" className="block text-xs font-medium text-[#d4d4d8]">
              Portfolio URL
            </label>
            <AuthDarkInput
              id="portfolioUrl"
              type="url"
              placeholder="https://studionova.com/work"
              icon={<Link2 className="h-4 w-4" />}
              {...register("portfolioUrl")}
            />
            {errors.portfolioUrl ? (
              <p className="text-[11px] text-red-400">{errors.portfolioUrl.message}</p>
            ) : null}
          </div>

          <div className="space-y-1">
            <label htmlFor="website" className="block text-xs font-medium text-[#d4d4d8]">
              Website (optional)
            </label>
            <AuthDarkInput
              id="website"
              type="url"
              placeholder="https://studionova.com"
              icon={<Globe className="h-4 w-4" />}
              {...register("website")}
            />
            {errors.website ? (
              <p className="text-[11px] text-red-400">{errors.website.message}</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="bio" className="block text-xs font-medium text-[#d4d4d8]">
            Creator Bio
          </label>
          <textarea
            id="bio"
            rows={3}
            placeholder="Describe your templates, platforms (Next.js, Squarespace, Framer), and design specialty..."
            className="w-full rounded-lg border border-white/10 bg-[#141414] px-3 py-2 text-sm text-[#fafafa] placeholder:text-[#6e6e73] transition-colors focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-white/15"
            {...register("bio")}
          />
          {errors.bio ? (
            <p className="text-[11px] text-red-400">{errors.bio.message}</p>
          ) : null}
        </div>

        <label className="flex cursor-pointer items-start gap-2 text-xs text-[#a1a1a1]">
          <input
            type="checkbox"
            className="mt-0.5 size-4 rounded border border-white/20 bg-[#141414] accent-[#4fd1c5]"
            {...register("acceptAgreement")}
          />
          <span>
            I accept the{" "}
            <Link href="/seller-agreement" className="text-[#4fd1c5] hover:underline">
              Looksbay Seller Agreement
            </Link>{" "}
            (20% fee, 14-day escrow hold, $50 min payout).
          </span>
        </label>
        {errors.acceptAgreement ? (
          <p className="text-[11px] text-red-400">{errors.acceptAgreement.message}</p>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="h-10 w-full rounded-lg bg-[#e5e5e5] px-4 text-sm font-semibold text-[#171717] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? "Creating Seller Account..." : "Create Seller Account"}
        </button>
      </form>

      <div className="mt-5 space-y-1.5 text-center text-xs text-[#a1a1a1]">
        <p>
          Already verified?{" "}
          <Link
            href="/seller/apply"
            prefetch={false}
            className="font-semibold text-[#4fd1c5] hover:underline"
          >
            Complete Seller Application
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
