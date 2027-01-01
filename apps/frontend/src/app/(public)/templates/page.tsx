import { Suspense } from "react";
import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { apiClient, apiClientWithMeta } from "@/lib/api-client";
import { CatalogBrowser } from "@/features/catalog/catalog-browser";
import type { PublicCategory, PublicTemplateItem } from "@/features/catalog/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Website Templates Marketplace — Squarespace, Next.js & WordPress",
  description:
    "Browse conversion-ready Squarespace 7.1, Next.js, and WordPress website templates crafted by vetted independent creators and Looksbay Studio.",
  alternates: { canonical: "/templates" },
};

export default async function TemplatesPage() {
  let initialItems: PublicTemplateItem[] = [];
  let initialMeta = { page: 1, pageSize: 12, total: 0, totalPages: 1 };
  let categories: PublicCategory[] = [];

  try {
    const [tplRes, catRes] = await Promise.all([
      apiClientWithMeta<PublicTemplateItem[]>("/api/v1/templates?page=1&pageSize=12", {
        cache: "no-store",
      }),
      apiClient<PublicCategory[]>("/api/v1/categories?pageSize=100", {
        cache: "no-store",
      }),
    ]);
    initialItems = tplRes.data;
    initialMeta = tplRes.meta;
    categories = catRes;
  } catch {
    // CatalogBrowser handles retry UI gracefully if API is down
  }

  const schemaJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Looksbay Website Templates Marketplace",
    url: "https://www.looksbay.com/templates",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: initialItems.length,
      itemListElement: initialItems.map((t, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: `https://www.looksbay.com/templates/${t.slug}`,
        name: t.title,
      })),
    },
  };

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaJsonLd) }}
      />

      <section className="border-b border-black/[0.06] bg-[#F5F5F7] px-6 py-14 text-center">
        <div className="mx-auto max-w-[820px]">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#0077ED]/20 bg-[#0077ED]/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#0077ED]">
            <Sparkles size={13} />
            Curated Template Marketplace
          </span>
          <h1 className="text-[clamp(28px,4vw,52px)] font-black tracking-tight text-[#1D1D1F] leading-[1.08]">
            Premium Website Templates{" "}
            <span className="apple-gradient-heading block mt-1">
              Ready to Launch Fast
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-[600px] text-base text-[#59595e]">
            Shop vetted Squarespace 7.1, Next.js, and WordPress templates with verified licensing, instant downloads, or guided creator transfers.
          </p>
        </div>
      </section>

      <Suspense fallback={<div className="site-container py-10 text-sm text-[#59595e]">Loading marketplace...</div>}>
        <CatalogBrowser
          initialItems={initialItems}
          initialMeta={initialMeta}
          categories={categories}
        />
      </Suspense>
    </div>
  );
}
