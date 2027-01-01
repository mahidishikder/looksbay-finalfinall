"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/auth-context";
import {
  User,
  LogOut,
  ChevronDown,
  ShieldCheck,
  LayoutDashboard,
  Store,
  Sparkles,
} from "lucide-react";

export function HeaderAuth() {
  const router = useRouter();
  const { user, openAuth, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!user) {
    return (
      <button
        type="button"
        onClick={() => openAuth("login")}
        className="group inline-flex items-center gap-2.5 rounded-full border border-[#005BB5]/45 bg-white py-1.5 pl-1.5 pr-4 text-[15px] font-bold text-[#005BB5] shadow-[0_2px_8px_rgba(0,91,181,0.08)] transition-all hover:border-[#005BB5] hover:bg-[#005BB5]/[0.04] hover:shadow-[0_4px_14px_rgba(0,91,181,0.15)] active:scale-95"
      >
        <span className="grid size-8 place-items-center rounded-full bg-[#0062C4] text-white shadow-xs transition-transform group-hover:scale-105">
          <User size={18} strokeWidth={2.4} />
        </span>
        <span className="font-bold tracking-tight">Log In</span>
      </button>
    );
  }

  const initial = (user.name || user.email || "U").charAt(0).toUpperCase();
  const isAdmin = user.role === "ADMIN";
  const isSeller = user.role === "SELLER" || user.role === "ADMIN";

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setDropdownOpen((prev) => !prev)}
        className="flex items-center gap-2.5 rounded-full border border-black/10 bg-[#f5f5f7] py-1.5 pl-1.5 pr-3.5 text-sm font-semibold text-[#1d1d1f] transition-all hover:bg-white hover:border-[#0077ed]/30 hover:shadow-xs"
        aria-expanded={dropdownOpen}
      >
        <span className="grid size-9 place-items-center rounded-full bg-gradient-to-tr from-[#0077ed] to-[#7928ca] text-sm font-bold text-white shadow-xs">
          {initial}
        </span>
        <span className="max-w-[120px] truncate text-left text-[14px] font-bold text-[#1d1d1f]">
          {user.name.split(" ")[0]}
        </span>
        <ChevronDown
          size={15}
          className={`text-[#86868b] transition-transform ${dropdownOpen ? "rotate-180" : ""}`}
        />
      </button>

      {dropdownOpen && (
        <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-black/10 bg-white p-2.5 shadow-xl z-50 animate-fade-in">
          <div className="border-b border-black/5 px-3 py-2.5">
            <p className="text-sm font-bold text-[#1d1d1f] truncate">{user.name}</p>
            <p className="text-xs text-[#86868b] truncate mt-0.5">{user.email}</p>
          </div>

          <div className="py-1 space-y-0.5">
            <Link
              href="/dashboard"
              onClick={() => setDropdownOpen(false)}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors"
            >
              <LayoutDashboard size={14} className="text-[#0077ed]" />
              <span>Buyer Dashboard</span>
            </Link>

            {isSeller ? (
              <Link
                href="/seller"
                onClick={() => setDropdownOpen(false)}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors"
              >
                <Store size={14} className="text-[#0077ed]" />
                <span>Seller Panel</span>
              </Link>
            ) : (
              <Link
                href="/become-a-seller"
                onClick={() => setDropdownOpen(false)}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors"
              >
                <Sparkles size={14} className="text-[#0077ed]" />
                <span>Become a Seller</span>
              </Link>
            )}

            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setDropdownOpen(false)}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors"
              >
                <ShieldCheck size={14} className="text-[#0077ed]" />
                <span>Admin Panel</span>
              </Link>
            )}

            <button
              type="button"
              onClick={async () => {
                await logout();
                setDropdownOpen(false);
                router.refresh();
              }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut size={14} />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
