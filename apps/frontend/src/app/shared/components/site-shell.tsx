"use client";

import React from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Header, Footer } from "./site-components";

const AiAssistant = dynamic(
  () => import("./ai-assistant").then((mod) => mod.AiAssistant),
  { ssr: false }
);

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPanelRoute =
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/dashboard") ||
    (pathname?.startsWith("/seller") && !pathname.startsWith("/seller/apply"));

  const isAuthRoute =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname?.startsWith("/register") ||
    pathname?.startsWith("/forgot-password") ||
    pathname?.startsWith("/reset-password") ||
    pathname?.startsWith("/verify-email");

  if (isPanelRoute || isAuthRoute) {
    return <main className="min-h-screen w-full">{children}</main>;
  }

  return (
    <>
      <Header />
      <main className="min-h-screen">{children}</main>
      <Footer />
      <AiAssistant />
    </>
  );
}
