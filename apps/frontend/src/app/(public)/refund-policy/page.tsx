import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Refund Policy | Looksbay",
};

export default function RefundPolicyPage() {
  return (
    <div className="site-container max-w-3xl py-16 space-y-6">
      <h1 className="text-3xl font-black text-[#1d1d1f]">Refund Policy</h1>
      <p className="text-sm text-[#59595e]">Effective Date: January 1, 2027</p>
      <div className="space-y-4 text-sm leading-7 text-[#515154]">
        <p>
          Digital website templates are non-returnable once a ZIP archive has been downloaded or a hosted platform site transfer has been delivered, except where the item is materially defective or fails to match its published description.
        </p>
        <p>
          Buyers may submit a refund request directly from their Order Detail page within the Buyer Dashboard. Our admin team reviews each request with the creator before issuing a refund and revoking the license key.
        </p>
      </div>
    </div>
  );
}
