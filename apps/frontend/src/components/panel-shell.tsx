"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  HelpCircle,
  LogOut,
  Mail,
  Menu,
  Moon,
  PanelLeft,
  Rocket,
  Search,
  Settings,
  ShoppingBag,
  Store,
  Sun,
  X,
} from "lucide-react";
import { Avatar, AvatarFallback, Badge, Button } from "@looksbay/ui";
import { useAuth } from "@/app/shared/context/auth-context";

export interface PanelNavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  exact?: boolean;
  group?: string;
}

export interface PanelPlanCard {
  label: string;
  percent: number;
  statusText: string;
  caption: string;
  ctaLabel: string;
  ctaHref: string;
}

const THEME_STORAGE_KEY = "looksbay_dashboard_theme";
const THEME_EVENT = "looksbay-dashboard-theme-change";

function subscribeTheme(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function getThemeSnapshot(): "dark" | "light" {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function PanelShell({
  title,
  subtitle,
  userLabel,
  userEmail,
  navItems,
  primaryHref = "/templates",
  settingsHref,
  ticketsHref,
  ordersHref,
  planCard,
  children,
}: {
  title: string;
  subtitle: string;
  userLabel: string;
  userEmail: string;
  navItems: PanelNavItem[];
  primaryHref?: string;
  settingsHref?: string;
  ticketsHref?: string;
  ordersHref?: string;
  planCard?: PanelPlanCard;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => "dark");
  const isDark = theme === "dark";

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const notifBoxRef = useRef<HTMLDivElement>(null);
  const profileBoxRef = useRef<HTMLDivElement>(null);

  const toggleTheme = () => {
    const next = isDark ? "light" : "dark";
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
      window.dispatchEvent(new Event(THEME_EVENT));
    } catch {
      // Ignore storage failures
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setCollapsed((c) => !c);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setSearchOpen(false);
      }
      if (notifBoxRef.current && !notifBoxRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileBoxRef.current && !profileBoxRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const isActive = (item: PanelNavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const groupedSections = useMemo(() => {
    const sections: { heading: string; items: PanelNavItem[] }[] = [];
    const map = new Map<string, PanelNavItem[]>();
    for (const item of navItems) {
      const key = item.group ?? "Navigation";
      const bucket = map.get(key);
      if (bucket) {
        bucket.push(item);
      } else {
        const arr = [item];
        map.set(key, arr);
        sections.push({ heading: key, items: arr });
      }
    }
    return sections;
  }, [navItems]);

  const filteredNavItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return navItems.slice(0, 8);
    return navItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.group ?? "").toLowerCase().includes(q) ||
        item.href.toLowerCase().includes(q)
    );
  }, [navItems, searchQuery]);

  const initials = useMemo(() => {
    const parts = (userLabel || "LB").trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
    }
    return (userLabel || "LB").slice(0, 2).toUpperCase();
  }, [userLabel]);

  const resolvedSettingsHref =
    settingsHref ||
    navItems.find((i) => i.href.endsWith("/settings"))?.href ||
    "/dashboard/settings";
  const resolvedTicketsHref =
    ticketsHref ||
    navItems.find((i) => i.href.endsWith("/tickets"))?.href ||
    "/dashboard/tickets";
  const resolvedOrdersHref =
    ordersHref ||
    navItems.find((i) => i.href.includes("/orders") || i.href.includes("/sales"))?.href ||
    "/templates";

  const activePlan: PanelPlanCard = planCard ?? {
    label: subtitle,
    percent: 78,
    statusText: "78%",
    caption: "Marketplace synced with PostgreSQL 17",
    ctaLabel: "Explore Marketplace",
    ctaHref: primaryHref,
  };

  const renderSidebarBody = (isCompact: boolean) => (
    <div className="flex h-full flex-col justify-between">
      <div className="min-h-0 flex-1 overflow-y-auto no-scrollbar">
        {/* Brand Header */}
        <div
          className={`flex h-14 items-center border-b border-[var(--sidebar-border)] ${
            isCompact ? "justify-center px-2" : "justify-between px-3.5"
          }`}
        >
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <span className="grid size-7 shrink-0 place-items-center rounded-md bg-foreground text-background">
              <span className="text-xs font-black tracking-tighter">L</span>
            </span>
            {!isCompact && (
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[13.5px] font-bold text-foreground">Looksbay</p>
                <p className="truncate text-[11px] text-muted-foreground">{title}</p>
              </div>
            )}
          </Link>
          {!isCompact && (
            <span className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
              V.1.0
            </span>
          )}
        </div>

        {/* Grouped Navigation */}
        <nav className="space-y-4 px-2.5 py-4" aria-label={title}>
          {groupedSections.map((section) => (
            <div key={section.heading} className="space-y-1">
              <p
                className={`px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground ${
                  isCompact ? "text-center" : ""
                }`}
              >
                {isCompact ? "•••" : section.heading}
              </p>
              {section.items.map((item) => {
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={isCompact ? item.label : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center rounded-lg text-[13px] font-medium transition-colors ${
                      isCompact ? "justify-center p-2.5" : "gap-2.5 px-2.5 py-2"
                    } ${
                      active
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    }`}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    {!isCompact && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Footer Usage / Action Box */}
      <div className="border-t border-[var(--sidebar-border)] p-3 space-y-2.5">
        {!isCompact ? (
          <>
            <div className="rounded-xl border border-border bg-background/70 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                <span className="flex items-center gap-1.5">
                  <Rocket size={14} className="shrink-0" />
                  <span className="truncate">{activePlan.label}</span>
                </span>
                <span className="font-mono text-muted-foreground">{activePlan.statusText}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/15">
                <div
                  className="h-full rounded-full bg-foreground transition-all"
                  style={{ width: `${Math.min(100, Math.max(8, activePlan.percent))}%` }}
                />
              </div>
              <p className="text-[11px] leading-snug text-muted-foreground">{activePlan.caption}</p>
              <Link
                href={activePlan.ctaHref}
                className="flex h-8 w-full items-center justify-center rounded-lg bg-[#4fd1c5] text-xs font-semibold text-[#042f2e] transition-colors hover:bg-[#38b2ac]"
              >
                {activePlan.ctaLabel}
              </Link>
            </div>

            <div className="space-y-0.5 pt-1">
              <Link
                href={resolvedTicketsHref}
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <HelpCircle size={14} />
                <span>Support Center</span>
              </Link>
              <Link
                href={primaryHref}
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <ArrowLeft size={14} />
                <span>Back to Marketplace</span>
              </Link>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <Link
              href={resolvedTicketsHref}
              title="Support Center"
              className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <HelpCircle size={16} />
            </Link>
            <Link
              href={primaryHref}
              title="Back to Marketplace"
              className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <ArrowLeft size={16} />
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      className={`dashboard-theme ${isDark ? "dark" : ""} flex min-h-screen w-full bg-[var(--sidebar)] text-foreground`}
    >
      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="h-full w-64 border-r border-[var(--sidebar-border)] bg-[var(--sidebar)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end p-2 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
                aria-label="Close sidebar"
              >
                <X size={16} />
              </button>
            </div>
            <div className="h-[calc(100%-48px)]">{renderSidebarBody(false)}</div>
          </aside>
        </div>
      )}

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden shrink-0 transition-[width] duration-200 lg:block ${
          collapsed ? "w-[64px]" : "w-[252px]"
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarBody(collapsed)}</div>
      </aside>

      {/* Inset Workspace Frame */}
      <div className="min-w-0 flex-1 p-2">
        <div className="flex min-h-[calc(100vh-16px)] flex-col overflow-hidden rounded-xl border border-border bg-background">
          {/* Top Header */}
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-border bg-background/95 px-3 backdrop-blur sm:px-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
                aria-label="Open menu"
              >
                <Menu size={18} />
              </button>

              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                className="hidden size-8 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground lg:grid"
                aria-label="Toggle sidebar"
                title="Toggle sidebar (Ctrl+B)"
              >
                <PanelLeft size={18} />
              </button>

              <div className="mx-1 hidden h-4 w-px bg-border sm:block" />

              {/* Search Bar */}
              <div ref={searchBoxRef} className="relative hidden sm:block">
                <div className="relative flex items-center">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3 text-muted-foreground"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onFocus={() => setSearchOpen(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setSearchOpen(true);
                    }}
                    placeholder="Search...."
                    aria-label="Search portal navigation"
                    className="h-8 w-56 rounded-lg border border-border bg-card/70 pl-9 pr-12 text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none md:w-72"
                  />
                  <span className="pointer-events-none absolute right-2 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    ⌘K
                  </span>
                </div>

                {searchOpen && (
                  <div className="absolute left-0 top-10 z-40 w-80 overflow-hidden rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-2xl">
                    {filteredNavItems.length === 0 ? (
                      <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                        No matching sections found
                      </p>
                    ) : (
                      filteredNavItems.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery("");
                          }}
                          className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium hover:bg-accent"
                        >
                          <span className="flex items-center gap-2 text-foreground">
                            <span className="text-muted-foreground">{item.icon}</span>
                            {item.label}
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {item.group || title}
                          </span>
                        </Link>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right Utility Controls */}
            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                title={isDark ? "Light mode" : "Dark mode"}
                className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                {isDark ? <Sun size={17} /> : <Moon size={17} />}
              </button>

              <Link
                href={resolvedOrdersHref}
                aria-label="Orders & Purchases"
                className="relative grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <ShoppingBag size={17} />
              </Link>

              {/* Notifications Dropdown */}
              <div ref={notifBoxRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
                  className="relative grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <Bell size={17} />
                  <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-rose-500" />
                </button>
                {notifOpen && (
                  <div className="absolute right-0 top-10 z-40 w-72 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-2xl">
                    <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
                      <p className="text-xs font-semibold">Workspace Activity</p>
                      <Badge variant="secondary" className="text-[10px]">
                        Live
                      </Badge>
                    </div>
                    <div className="space-y-2 text-xs">
                      <Link
                        href={resolvedTicketsHref}
                        onClick={() => setNotifOpen(false)}
                        className="block rounded-lg p-2 hover:bg-accent"
                      >
                        <p className="font-medium text-foreground">Support &amp; Tickets</p>
                        <p className="text-[11px] text-muted-foreground">
                          Check open buyer/seller conversations
                        </p>
                      </Link>
                      <Link
                        href={resolvedOrdersHref}
                        onClick={() => setNotifOpen(false)}
                        className="block rounded-lg p-2 hover:bg-accent"
                      >
                        <p className="font-medium text-foreground">Orders &amp; Activity</p>
                        <p className="text-[11px] text-muted-foreground">
                          Inspect latest marketplace transactions
                        </p>
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <Link
                href={resolvedTicketsHref}
                aria-label="Messages & Tickets"
                className="hidden size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:grid"
              >
                <Mail size={17} />
              </Link>

              {/* Profile Menu */}
              <div ref={profileBoxRef} className="relative pl-1">
                <button
                  type="button"
                  onClick={() => setProfileOpen((o) => !o)}
                  aria-label="Open account menu"
                  className="flex items-center gap-2 rounded-full p-0.5 transition-colors hover:bg-accent"
                >
                  <Avatar className="size-8 border border-border">
                    <AvatarFallback className="text-[11px] font-semibold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-10 z-40 w-64 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-2xl space-y-2">
                    <div className="border-b border-border pb-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {userLabel}
                        </p>
                        <Badge variant="outline" className="text-[10px]">
                          {user?.role || "USER"}
                        </Badge>
                      </div>
                      <p className="truncate text-[11px] text-muted-foreground">{userEmail}</p>
                    </div>

                    <div className="space-y-0.5 text-xs">
                      <Link
                        href="/dashboard"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent"
                      >
                        <ShoppingBag size={14} />
                        <span>Buyer Dashboard</span>
                      </Link>
                      {(user?.role === "SELLER" || user?.role === "ADMIN") && (
                        <Link
                          href="/seller"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent"
                        >
                          <Store size={14} />
                          <span>Seller Portal</span>
                        </Link>
                      )}
                      {user?.role === "ADMIN" && (
                        <Link
                          href="/admin"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent"
                        >
                          <Rocket size={14} />
                          <span>Admin Console</span>
                        </Link>
                      )}
                      <Link
                        href={resolvedSettingsHref}
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent"
                      >
                        <Settings size={14} />
                        <span>Account Settings</span>
                      </Link>
                    </div>

                    <div className="border-t border-border pt-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 w-full justify-start rounded-lg px-2 text-xs text-rose-400 hover:bg-rose-500/10 hover:text-rose-300"
                        onClick={async () => {
                          setProfileOpen(false);
                          await logout();
                          router.push("/login");
                        }}
                      >
                        <LogOut size={14} />
                        Sign Out
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Main Dashboard Area */}
          <div className="flex-1 p-4 sm:p-5 lg:p-6 space-y-5">{children}</div>

          {/* Dashboard Footer */}
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3.5 text-xs text-muted-foreground">
            <span>© 2027 Looksbay Marketplace &amp; Studio. Built on Next.js 16 &amp; PostgreSQL 17.</span>
            <div className="flex items-center gap-4">
              <Link href="/templates" className="hover:text-foreground">
                Marketplace
              </Link>
              <Link href="/terms" className="hover:text-foreground">
                Terms
              </Link>
              <Link href="/privacy" className="hover:text-foreground">
                Privacy
              </Link>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
