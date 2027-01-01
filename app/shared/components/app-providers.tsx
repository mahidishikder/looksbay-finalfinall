"use client";

import React from "react";
import dynamic from "next/dynamic";
import { AuthProvider } from "../context/auth-context";
import { TrafficTracker } from "./traffic-tracker";

const AuthModal = dynamic(
  () => import("./auth-modal").then((mod) => mod.AuthModal),
  { ssr: false }
);

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <TrafficTracker />
      {children}
      <AuthModal />
    </AuthProvider>
  );
}
