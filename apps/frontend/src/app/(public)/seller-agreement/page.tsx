import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Seller Agreement | Looksbay",
};

export default function SellerAgreementPage() {
  return (
    <div className="site-container max-w-3xl py-16 space-y-6">
      <h1 className="text-3xl font-black text-[#1d1d1f]">Seller Agreement</h1>
      <p className="text-sm text-[#59595e]">Version 1.0 · Marketplace Creator Terms</p>
      <div className="space-y-4 text-sm leading-7 text-[#515154]">
        <p>
          Approved sellers retain ownership of their intellectual property while granting Looksbay the non-exclusive right to host previews, market, and distribute licensed copies to buyers.
        </p>
        <p>
          Standard platform commission is 20% per sale (configurable in platform settings). Seller net earnings are held for 14 days to cover potential refund reviews before becoming available for payout (minimum $50.00).
        </p>
        <p>
          For TRANSFER templates (Squarespace, Wix, Webflow, Shopify), sellers agree to transfer or duplicate the site promptly once the buyer submits their account email.
        </p>
      </div>
    </div>
  );
}
