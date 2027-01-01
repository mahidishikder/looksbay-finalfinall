import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Template License | Looksbay",
};

export default function LicensePage() {
  return (
    <div className="site-container max-w-3xl py-16 space-y-6">
      <h1 className="text-3xl font-black text-[#1d1d1f]">Single Commercial License</h1>
      <p className="text-sm text-[#59595e]">Version 1.0 · USD Marketplace License</p>
      <div className="space-y-4 text-sm leading-7 text-[#515154]">
        <p>
          Each purchase issues a unique license key valid for one end-product (one live website for yourself or a single client).
        </p>
        <p>
          You may modify layouts, styling, code, and content to suit your project. You may not repackage, redistribute, or resell the template as a competing template or UI kit.
        </p>
      </div>
    </div>
  );
}
