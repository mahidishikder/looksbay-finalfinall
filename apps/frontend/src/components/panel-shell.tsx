"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowLeft } from "lucide-react";

export interface PanelNavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  exact?: boolean;
}

export function PanelShell({
  title,
  subtitle,
  userLabel,
  userEmail,
  navItems,
  children,
}: {
  title: string;
  subtitle: string;
  userLabel: string;
  userEmail: string;
  navItems: PanelNavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (item: PanelNavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0077ed]">
            {subtitle}
          </p>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[#1d1d1f]">{title}</h2>
        </div>

        <nav className="space-y-1" aria-label={title}>
          {navItems.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[#0077ed] text-white shadow-xs"
                    : "text-[#1d1d1f] hover:bg-[#f5f5f7]"
                }`}
              >
                <span className={active ? "text-white" : "text-[#59595e]"}>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-black/8 pt-4">
        <div className="rounded-xl bg-[#f5f5f7] px-3 py-2.5">
          <p className="truncate text-xs font-bold text-[#1d1d1f]">{userLabel}</p>
          <p className="truncate text-[11px] text-[#59595e]">{userEmail}</p>
        </div>
        <Link
          href="/templates"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0077ed] hover:underline"
        >
          <ArrowLeft size={13} />
          Back to Marketplace
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      {/* Mobile Header */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-black/8 bg-white px-4 py-3 lg:hidden">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#0077ed]">
            {subtitle}
          </p>
          <p className="text-base font-extrabold text-[#1d1d1f]">{title}</p>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="grid size-10 place-items-center rounded-full border border-black/10 bg-[#f5f5f7] text-[#1d1d1f]"
          aria-label="Toggle panel menu"
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)}>
          <div
            className="h-full w-72 bg-white p-6 shadow-2xl overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-[1480px] gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-24 rounded-2xl border border-black/8 bg-white p-5 shadow-xs">
            {navContent}
          </div>
        </aside>

        <div className="min-w-0 flex-1 space-y-6">{children}</div>
      </div>
    </div>
  );
}
