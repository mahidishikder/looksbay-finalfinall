import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import {
  Heart,
  LayoutDashboard,
  MessageSquare,
  Package,
  Receipt,
  Settings,
  Star,
} from "lucide-react";
import { PanelShell, type PanelNavItem } from "@/components/panel-shell";
import { getServerSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

const navItems: PanelNavItem[] = [
  { label: "Overview", href: "/dashboard", icon: <LayoutDashboard size={17} />, exact: true, group: "DASHBOARD" },
  { label: "Purchases & Downloads", href: "/dashboard/purchases", icon: <Package size={17} />, group: "DASHBOARD" },
  { label: "Orders & Invoices", href: "/dashboard/orders", icon: <Receipt size={17} />, group: "DASHBOARD" },
  { label: "Wishlist", href: "/dashboard/wishlist", icon: <Heart size={17} />, group: "DASHBOARD" },
  { label: "My Reviews", href: "/dashboard/reviews", icon: <Star size={17} />, group: "ACCOUNT" },
  { label: "Support Tickets", href: "/dashboard/tickets", icon: <MessageSquare size={17} />, group: "ACCOUNT" },
  { label: "Account Settings", href: "/dashboard/settings", icon: <Settings size={17} />, group: "ACCOUNT" },
];

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await getServerSession();
  if (!user) {
    redirect("/login?next=/dashboard");
  }

  return (
    <PanelShell
      title="Buyer Dashboard"
      subtitle="Account Portal"
      userLabel={user.name}
      userEmail={user.email}
      navItems={navItems}
      primaryHref="/dashboard"
      ordersHref="/dashboard/orders"
      ticketsHref="/dashboard/tickets"
      settingsHref="/dashboard/settings"
      planCard={{
        label: "Become a Creator",
        percent: 100,
        statusText: "Open Store",
        caption: "Sell Webflow, Framer & Next.js templates on Looksbay",
        ctaLabel: "Apply as Seller",
        ctaHref: "/seller/apply",
      }}
    >
      {children}
    </PanelShell>
  );
}
