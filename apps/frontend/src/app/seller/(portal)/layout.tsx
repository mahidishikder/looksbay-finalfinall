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
  { label: "Overview", href: "/seller", icon: <BarChart3 size={17} />, exact: true },
  { label: "Templates", href: "/seller/templates", icon: <Layers size={17} /> },
  { label: "Sales", href: "/seller/sales", icon: <DollarSign size={17} /> },
  { label: "Fulfillments", href: "/seller/fulfillments", icon: <Send size={17} /> },
  { label: "Reviews", href: "/seller/reviews", icon: <Star size={17} /> },
  { label: "Coupons", href: "/seller/coupons", icon: <Tag size={17} /> },
  { label: "Payouts & Ledger", href: "/seller/payouts", icon: <Wallet size={17} /> },
  { label: "Support Tickets", href: "/seller/tickets", icon: <MessageSquare size={17} /> },
  { label: "Seller Settings", href: "/seller/settings", icon: <Settings size={17} /> },
  { label: "Buyer Account", href: "/dashboard", icon: <ShoppingBag size={17} /> },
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
    >
      {children}
    </PanelShell>
  );
}
