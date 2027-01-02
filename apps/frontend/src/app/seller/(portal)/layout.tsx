import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import {
  BarChart3,
  DollarSign,
  Layers,
  MessageSquare,
  Send,
  Settings,
  ShoppingBag,
  Star,
  Tag,
  Wallet,
} from "lucide-react";
import { PanelShell, type PanelNavItem } from "@/components/panel-shell";
import { getServerSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

const navItems: PanelNavItem[] = [
  { label: "Overview", href: "/seller", icon: <BarChart3 size={17} />, exact: true, group: "DASHBOARD" },
  { label: "Templates", href: "/seller/templates", icon: <Layers size={17} />, group: "DASHBOARD" },
  { label: "Sales", href: "/seller/sales", icon: <DollarSign size={17} />, group: "DASHBOARD" },
  { label: "Fulfillments", href: "/seller/fulfillments", icon: <Send size={17} />, group: "DASHBOARD" },
  { label: "Payouts & Ledger", href: "/seller/payouts", icon: <Wallet size={17} />, group: "MONETIZATION" },
  { label: "Coupons", href: "/seller/coupons", icon: <Tag size={17} />, group: "MONETIZATION" },
  { label: "Reviews", href: "/seller/reviews", icon: <Star size={17} />, group: "MONETIZATION" },
  { label: "Support Tickets", href: "/seller/tickets", icon: <MessageSquare size={17} />, group: "ACCOUNT" },
  { label: "Seller Settings", href: "/seller/settings", icon: <Settings size={17} />, group: "ACCOUNT" },
  { label: "Buyer Account", href: "/dashboard", icon: <ShoppingBag size={17} />, group: "ACCOUNT" },
];

export default async function SellerPortalLayout({ children }: { children: ReactNode }) {
  const user = await getServerSession();
  if (!user) {
    redirect("/login?next=/seller");
  }

  if (
    (user.role !== "SELLER" && user.role !== "ADMIN") ||
    !user.sellerProfile ||
    user.sellerProfile.status !== "APPROVED"
  ) {
    redirect("/seller/apply");
  }

  return (
    <PanelShell
      title={user.sellerProfile.displayName}
      subtitle="Seller Panel"
      userLabel={`@${user.sellerProfile.handle}`}
      userEmail={user.email}
      navItems={navItems}
      primaryHref="/seller"
      ordersHref="/seller/sales"
      ticketsHref="/seller/tickets"
      settingsHref="/seller/settings"
      planCard={{
        label: "Creator Tier",
        percent: 88,
        statusText: "88% Active",
        caption: "Publish unlimited UI kits & withdraw earnings on demand",
        ctaLabel: "New Template",
        ctaHref: "/seller/templates/new",
      }}
    >
      {children}
    </PanelShell>
  );
}
