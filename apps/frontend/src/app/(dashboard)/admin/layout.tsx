import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import {
  BarChart3,
  Briefcase,
  FolderTree,
  History,
  Layers,
  MessageSquare,
  Receipt,
  RotateCcw,
  Settings,
  Star,
  Store,
  Users,
  Wallet,
} from "lucide-react";
import { PanelShell, type PanelNavItem } from "@/components/panel-shell";
import { getServerSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

const navItems: PanelNavItem[] = [
  { label: "Overview", href: "/admin", icon: <BarChart3 size={17} />, exact: true, group: "DASHBOARD" },
  { label: "Orders", href: "/admin/orders", icon: <Receipt size={17} />, group: "DASHBOARD" },
  { label: "Templates Queue", href: "/admin/templates", icon: <Layers size={17} />, group: "DASHBOARD" },
  { label: "Categories", href: "/admin/categories", icon: <FolderTree size={17} />, group: "DASHBOARD" },
  { label: "Users", href: "/admin/users", icon: <Users size={17} />, group: "OPERATIONS" },
  { label: "Sellers", href: "/admin/sellers", icon: <Store size={17} />, group: "OPERATIONS" },
  { label: "Refunds", href: "/admin/refunds", icon: <RotateCcw size={17} />, group: "OPERATIONS" },
  { label: "Payouts", href: "/admin/payouts", icon: <Wallet size={17} />, group: "OPERATIONS" },
  { label: "Reviews", href: "/admin/reviews", icon: <Star size={17} />, group: "OPERATIONS" },
  { label: "Tickets", href: "/admin/tickets", icon: <MessageSquare size={17} />, group: "OPERATIONS" },
  { label: "Agency Desk", href: "/admin/agency", icon: <Briefcase size={17} />, group: "SYSTEM" },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: <History size={17} />, group: "SYSTEM" },
  { label: "Settings", href: "/admin/settings", icon: <Settings size={17} />, group: "SYSTEM" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getServerSession();
  if (!user) {
    redirect("/login?next=/admin");
  }
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  return (
    <PanelShell
      title="Admin Console"
      subtitle="Looksbay Operations"
      userLabel={user.name}
      userEmail={user.email}
      navItems={navItems}
      primaryHref="/admin"
      ordersHref="/admin/orders"
      ticketsHref="/admin/tickets"
      settingsHref="/admin/settings"
      planCard={{
        label: "Operations SLA",
        percent: 94,
        statusText: "94% Live SLA",
        caption: "Monitor moderation queues, refunds & creator payouts live",
        ctaLabel: "Review Templates",
        ctaHref: "/admin/templates",
      }}
    >
      {children}
    </PanelShell>
  );
}
