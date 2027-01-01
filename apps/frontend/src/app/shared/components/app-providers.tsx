"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@looksbay/ui";
import { makeQueryClient } from "@/lib/query-client";
import { AuthProvider } from "../context/auth-context";
import { TrafficTracker } from "./traffic-tracker";

const AuthModal = dynamic(
  () => import("./auth-modal").then((mod) => mod.AuthModal),
  { ssr: false }
);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => makeQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TrafficTracker />
        {children}
        <AuthModal />
        <Toaster richColors position="top-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
