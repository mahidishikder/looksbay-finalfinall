import * as React from "react";
import { cn } from "../lib/utils.js";

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-xl bg-muted", className)}
      {...props}
    />
  );
}

export function Separator({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("h-px w-full bg-border", className)} {...props} />;
}

export function Alert({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  variant?: "default" | "destructive" | "success" | "warning";
}) {
  const styles = {
    default: "border-border bg-accent/60 text-foreground",
    destructive: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
    success: "border-teal-500/30 bg-teal-500/10 text-emerald-800 dark:text-teal-300",
    warning: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  }[variant];

  return (
    <div
      role="alert"
      className={cn("rounded-xl border px-4 py-3 text-sm", styles, className)}
      {...props}
    />
  );
}
