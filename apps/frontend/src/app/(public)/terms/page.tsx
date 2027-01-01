import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | Looksbay",
};

export default function TermsPage() {
  return (
    <div className="site-container max-w-3xl py-16 space-y-6">
      <h1 className="text-3xl font-black text-[#1d1d1f]">Terms of Service</h1>
      <p className="text-sm text-[#59595e]">Effective Date: January 1, 2027</p>
      <div className="space-y-4 text-sm leading-7 text-[#515154]">
        <p>
          Welcome to Looksbay (looksbay.com). By creating an account, purchasing a template, or publishing templates as a seller, you agree to these Terms of Service.
        </p>
        <p>
          All template purchases grant one single commercial license per order unless explicitly stated otherwise. Sharing, reselling, or redistributing source ZIP files or transfer duplicates is strictly prohibited.
        </p>
        <p>
          Looksbay reserves the right to suspend accounts or listings that violate intellectual property, security policies, or marketplace guidelines.
        </p>
      </div>
    </div>
  );
}
