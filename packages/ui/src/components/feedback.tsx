import * as React from "react";
import { cn } from "../lib/utils.js";

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-xl bg-[#e5e5ea]/70", className)}
      {...props}
    />
  );
}

export function Separator({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("h-px w-full bg-[#e5e5ea]", className)} {...props} />;
}

export function Alert({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  variant?: "default" | "destructive" | "success" | "warning";
}) {
  const styles = {
    default: "border-[#0077ed]/20 bg-[#0077ed]/5 text-[#1d1d1f]",
    destructive: "border-red-200 bg-red-50 text-red-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
  }[variant];

  return (
    <div
      role="alert"
      className={cn("rounded-xl border px-4 py-3 text-sm", styles, className)}
      {...props}
    />
  );
}
