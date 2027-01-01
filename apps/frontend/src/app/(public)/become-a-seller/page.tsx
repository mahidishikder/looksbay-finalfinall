import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, DollarSign, ShieldCheck, Zap } from "lucide-react";
import { Button, Card } from "@looksbay/ui";

export const metadata: Metadata = {
  title: "Become a Seller | Looksbay Marketplace",
  description:
    "Publish Squarespace, Next.js, WordPress, Shopify, and Webflow templates on Looksbay and earn 80% net revenue on every sale.",
};

export default function BecomeASellerPage() {
  return (
    <div className="min-h-screen bg-white pb-20">
      <section className="border-b border-black/6 bg-[#f5f5f7] px-6 py-16 text-center">
        <div className="mx-auto max-w-[780px] space-y-5">
          <span className="inline-block rounded-full bg-[#0077ed]/10 px-4 py-1 text-xs font-bold uppercase tracking-widest text-[#0077ed]">
            Creator Program
          </span>
          <h1 className="text-[clamp(30px,4vw,52px)] font-black tracking-tight text-[#1d1d1f] leading-tight">
            Sell Your Website Templates on Looksbay
          </h1>
          <p className="mx-auto max-w-[600px] text-base text-[#59595e]">
            Reach agency clients and founders looking for Squarespace 7.1, Next.js, Webflow, and WordPress builds. Keep 80% of every sale.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link href="/seller/apply">
              <Button size="lg">
                Apply as a Seller
                <ArrowRight size={16} />
              </Button>
            </Link>
            <Link href="/seller-agreement">
              <Button variant="outline" size="lg">
                Read Seller Agreement
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="site-container py-14 grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card className="p-7 space-y-3">
          <DollarSign className="text-[#0077ed]" size={24} />
          <h2 className="text-lg font-extrabold text-[#1d1d1f]">80% Creator Revenue Share</h2>
          <p className="text-sm text-[#59595e]">
            Simple 20% marketplace commission. Earnings clear after a 14-day hold and can be withdrawn starting at $50.00.
          </p>
        </Card>

        <Card className="p-7 space-y-3">
          <Zap className="text-[#0077ed]" size={24} />
          <h2 className="text-lg font-extrabold text-[#1d1d1f]">ZIP Downloads &amp; Site Transfers</h2>
          <p className="text-sm text-[#59595e]">
            Ship code/theme archives with signed S3 downloads or handle hosted Squarespace/Wix/Webflow account transfers cleanly.
          </p>
        </Card>

        <Card className="p-7 space-y-3">
          <ShieldCheck className="text-[#0077ed]" size={24} />
          <h2 className="text-lg font-extrabold text-[#1d1d1f]">Built-in Licensing &amp; Coupons</h2>
          <p className="text-sm text-[#59595e]">
            Every purchase issues a verifiable license key, PDF invoice, analytics dashboard, and custom promotional coupons.
          </p>
        </Card>
      </section>

      <section className="site-container">
        <Card className="p-8 space-y-4 bg-[#f5f5f7]">
          <h2 className="text-xl font-extrabold text-[#1d1d1f]">Requirements to Join</h2>
          <ul className="space-y-2 text-sm text-[#515154]">
            <li className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-[#0077ed]" />
              Verified Looksbay email account
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-[#0077ed]" />
              Live portfolio showcasing original website designs or code templates
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-[#0077ed]" />
              Commitment to clean documentation and responsive buyer support
            </li>
          </ul>
        </Card>
      </section>
    </div>
  );
}
