"use client";

import React, { createContext, useContext, useState } from "react";
import type { Role } from "@looksbay/shared";
import { authClient } from "@/lib/auth-client";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: Role;
  image?: string | null;
}

interface AuthContextType {
  user: UserProfile | null;
  isLoading: boolean;
  isModalOpen: boolean;
  modalMode: "login" | "signup";
  openAuth: (mode?: "login" | "signup") => void;
  closeAuth: () => void;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data: session, isPending, refetch } = authClient.useSession();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"login" | "signup">("login");

  const user: UserProfile | null = session?.user
    ? {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        emailVerified: Boolean(session.user.emailVerified),
        role: ((session.user as { role?: string }).role as Role | undefined) ?? "USER",
        image: session.user.image ?? null,
      }
    : null;

  const openAuth = (mode: "login" | "signup" = "login") => {
    setModalMode(mode);
    setIsModalOpen(true);
  };

  const closeAuth = () => {
    setIsModalOpen(false);
  };

  const login = async (
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await authClient.signIn.email({ email, password });
    if (res.error) {
      return { success: false, error: res.error.message || "Invalid credentials" };
    }
    await refetch();
    setIsModalOpen(false);
    return { success: true };
  };

  const register = async (
    name: string,
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await authClient.signUp.email({
      name,
      email,
      password,
      callbackURL: "/verify-email",
    });
    if (res.error) {
      return { success: false, error: res.error.message || "Failed to create account" };
    }
    await refetch();
    setIsModalOpen(false);
    return { success: true };
  };

  const logout = async () => {
    await authClient.signOut();
    await refetch();
  };

  const refreshSession = async () => {
    await refetch();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading: isPending,
        isModalOpen,
        modalMode,
        openAuth,
        closeAuth,
        login,
        register,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
