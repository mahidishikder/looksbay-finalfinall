"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Lock, Mail, User } from "lucide-react";
import { Alert, Button, Card, Input, Label, toast } from "@looksbay/ui";
import { authClient } from "@/lib/auth-client";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterValues) => {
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
    <div className="min-h-[82vh] flex items-center justify-center bg-[#f5f5f7] px-4 py-14">
      <Card className="w-full max-w-[480px] p-8 sm:p-10 shadow-card">
        <div className="mb-7 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-[#0077ed]">
            Looksbay Marketplace
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-black tracking-tight text-[#1d1d1f]">
            Create Your Account
          </h1>
          <p className="mt-2 text-sm text-[#59595e]">
            Buy templates, track transfers, or apply to publish your own work.
          </p>
        </div>

        {serverError ? (
          <Alert variant="destructive" className="mb-5">
            {serverError}
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Full Name</Label>
            <div className="relative">
              <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#86868b]" />
              <Input
                id="name"
                type="text"
                placeholder="Alex Morgan"
                className="pl-10"
                {...register("name")}
              />
            </div>
            {errors.name ? <p className="text-xs text-red-600">{errors.name.message}</p> : null}
          </div>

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
            <Label htmlFor="password">Password</Label>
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

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Creating account..." : "Create Account"}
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
          onClick={handleGoogleSignUp}
        >
          {googleLoading ? "Connecting..." : "Continue with Google"}
        </Button>

        <p className="mt-6 text-center text-xs text-[#59595e]">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-[#0077ed] hover:underline">
            Sign In
          </Link>
        </p>
      </Card>
    </div>
  );
}
