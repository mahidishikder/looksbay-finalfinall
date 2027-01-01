import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { apiClient, apiClientWithMeta } from "@/lib/api-client";
import { CatalogBrowser } from "@/features/catalog/catalog-browser";
import type { PublicCategory, PublicTemplateItem } from "@/features/catalog/types";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `${slug.replace(/-/g, " ")} Templates | Looksbay Marketplace`,
    alternates: { canonical: `/categories/${slug}` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;

  const categories = await apiClient<PublicCategory[]>("/api/v1/categories?pageSize=100", {
    cache: "no-store",
  }).catch(() => []);

  const current = categories.find((c) => c.slug === slug);
  if (!current) {
    notFound();
  }

  const tplRes = await apiClientWithMeta<PublicTemplateItem[]>(
    `/api/v1/templates?category=${encodeURIComponent(slug)}&page=1&pageSize=12`,
    { cache: "no-store" }
  ).catch(() => ({ data: [], meta: { page: 1, pageSize: 12, total: 0, totalPages: 1 } }));

  return (
    <div className="min-h-screen bg-white">
      <section className="border-b border-black/[0.06] bg-[#f5f5f7] px-6 py-12 text-center">
        <div className="mx-auto max-w-[780px]">
          <p className="text-xs font-bold uppercase tracking-widest text-[#0077ed]">Category</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-[#1d1d1f]">
            {current.name} Templates
          </h1>
          <p className="mt-2 text-sm text-[#59595e]">
            Curated {current.name.toLowerCase()} website templates built for speed and conversions.
          </p>
        </div>
      </section>

      <Suspense fallback={<div className="site-container py-10 text-sm">Loading...</div>}>
        <CatalogBrowser
          initialItems={tplRes.data}
          initialMeta={tplRes.meta}
          categories={categories}
          lockedCategorySlug={slug}
        />
      </Suspense>
    </div>
  );
}
