import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Looksbay",
};

export default function PrivacyPage() {
  return (
    <div className="site-container max-w-3xl py-16 space-y-6">
      <h1 className="text-3xl font-black text-[#1d1d1f]">Privacy Policy</h1>
      <p className="text-sm text-[#59595e]">Effective Date: January 1, 2027</p>
      <div className="space-y-4 text-sm leading-7 text-[#515154]">
        <p>
          Looksbay collects only the information necessary to operate your marketplace account, process template licenses, fulfill hosted platform transfers, and calculate seller payouts.
        </p>
        <p>
          Seller payout configuration details are encrypted at rest at the application layer and are never exposed in server logs or public API responses.
        </p>
        <p>
          For account deletion or data export requests, please contact our support team through your Buyer Dashboard ticket system or email helplooksbay@gmail.com.
        </p>
      </div>
    </div>
  );
}
