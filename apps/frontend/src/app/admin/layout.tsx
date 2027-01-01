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
  { label: "Overview", href: "/admin", icon: <BarChart3 size={17} />, exact: true },
  { label: "Users", href: "/admin/users", icon: <Users size={17} /> },
  { label: "Sellers", href: "/admin/sellers", icon: <Store size={17} /> },
  { label: "Templates Queue", href: "/admin/templates", icon: <Layers size={17} /> },
  { label: "Categories", href: "/admin/categories", icon: <FolderTree size={17} /> },
  { label: "Orders", href: "/admin/orders", icon: <Receipt size={17} /> },
  { label: "Refunds", href: "/admin/refunds", icon: <RotateCcw size={17} /> },
  { label: "Payouts", href: "/admin/payouts", icon: <Wallet size={17} /> },
  { label: "Reviews", href: "/admin/reviews", icon: <Star size={17} /> },
  { label: "Tickets", href: "/admin/tickets", icon: <MessageSquare size={17} /> },
  { label: "Settings", href: "/admin/settings", icon: <Settings size={17} /> },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: <History size={17} /> },
  { label: "Agency Desk", href: "/admin/agency", icon: <Briefcase size={17} /> },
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
    >
      {children}
    </PanelShell>
  );
}
