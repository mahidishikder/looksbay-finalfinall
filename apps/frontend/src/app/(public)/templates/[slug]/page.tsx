import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ChevronRight, Download, Send, Star } from "lucide-react";
import { formatCents } from "@looksbay/shared";
import { Badge, Card } from "@looksbay/ui";
import { apiClient, apiClientWithMeta } from "@/lib/api-client";
import type { PublicReviewItem, PublicTemplateDetail } from "@/features/catalog/types";
import { TemplateDetailActions } from "./template-detail-actions";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const template = await apiClient<PublicTemplateDetail>(
      `/api/v1/templates/${encodeURIComponent(slug)}`,
      { cache: "no-store" }
    );
    const ogImage = template.media[0]?.url;
    return {
      title: `${template.title} — ${template.platform} Template`,
      description: template.summary,
      alternates: { canonical: `/templates/${template.slug}` },
      openGraph: {
        title: template.title,
        description: template.summary,
        images: ogImage ? [{ url: ogImage }] : undefined,
      },
    };
  } catch {
    return { title: "Template Not Found | Looksbay" };
  }
}

export default async function TemplateDetailPage({ params }: Props) {
  const { slug } = await params;

  let template: PublicTemplateDetail;
  let reviews: PublicReviewItem[] = [];
  try {
    const [tpl, revRes] = await Promise.all([
      apiClient<PublicTemplateDetail>(`/api/v1/templates/${encodeURIComponent(slug)}`, {
        cache: "no-store",
      }),
      apiClientWithMeta<PublicReviewItem[]>(
        `/api/v1/templates/${encodeURIComponent(slug)}/reviews?pageSize=20`,
        { cache: "no-store" }
      ),
    ]);
    template = tpl;
    reviews = revRes.data;
  } catch {
    notFound();
  }

  const priceLabel = template.priceCents === 0 ? "Free" : formatCents(template.priceCents);
  const heroImg = template.media[0]?.url || "/images/service-templates.jpg";

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: template.title,
    description: template.summary,
    image: template.media.map((m) => m.url),
    brand: { "@type": "Brand", name: template.seller.displayName },
    offers: {
      "@type": "Offer",
      price: (template.priceCents / 100).toFixed(2),
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url: `https://www.looksbay.com/templates/${template.slug}`,
    },
    ...(template.ratingCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: template.ratingAvg,
            reviewCount: template.ratingCount,
          },
        }
      : {}),
  };

  return (
    <article className="min-h-screen bg-white pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />

      <div className="border-b border-black/[0.06] bg-[#f5f5f7]">
        <div className="site-container flex h-14 items-center justify-between text-xs text-[#59595e]">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2">
            <Link href="/" className="hover:text-[#0077ed]">
              Home
            </Link>
            <ChevronRight size={13} />
            <Link href="/templates" className="hover:text-[#0077ed]">
              Templates
            </Link>
            <ChevronRight size={13} />
            <Link href={`/categories/${template.category.slug}`} className="hover:text-[#0077ed]">
              {template.category.name}
            </Link>
            <ChevronRight size={13} />
            <span className="font-semibold text-[#1d1d1f]">{template.title}</span>
          </nav>
        </div>
      </div>

      <section className="site-container py-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Gallery */}
          <div className="space-y-4 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-black/8 bg-[#f5f5f7] p-4">
              <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-white">
                <img
                  src={heroImg}
                  alt={template.media[0]?.alt || template.title}
                  className="h-full w-full object-cover object-top"
                />
              </div>
            </div>

            {template.media.length > 1 ? (
              <div className="grid grid-cols-3 gap-3">
                {template.media.slice(1).map((m) => (
                  <div
                    key={m.id}
                    className="aspect-[16/10] overflow-hidden rounded-xl border border-black/8 bg-[#f5f5f7]"
                  >
                    <img
                      src={m.url}
                      alt={m.alt || template.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : null}

            <Card className="p-6 sm:p-8 space-y-5">
              <h2 className="text-xl font-extrabold text-[#1d1d1f]">About This Template</h2>
              <p className="whitespace-pre-line text-sm leading-7 text-[#515154]">
                {template.description}
              </p>

              {template.features.length > 0 ? (
                <div className="border-t border-black/6 pt-5">
                  <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#1d1d1f]">
                    Included Features
                  </h3>
                  <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {template.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2 text-sm text-[#515154]">
                        <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#0077ed]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </Card>

            {/* Reviews */}
            <Card className="p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-[#1d1d1f]">
                  Verified Buyer Reviews ({template.ratingCount})
                </h2>
                {template.ratingCount > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1d1d1f]">
                    <Star size={16} className="fill-amber-400 text-amber-400" />
                    {template.ratingAvg.toFixed(1)} / 5.0
                  </span>
                ) : null}
              </div>

              {reviews.length === 0 ? (
                <p className="text-sm text-[#59595e]">
                  No reviews yet. Purchase this template to leave the first verified review.
                </p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="rounded-xl border border-black/8 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#1d1d1f]">{rev.user.name}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                          <Star size={13} className="fill-amber-400 text-amber-400" />
                          {rev.rating}.0
                        </span>
                      </div>
                      <p className="text-sm text-[#515154]">{rev.comment}</p>
                      {rev.sellerReply ? (
                        <div className="mt-2 rounded-lg bg-[#f5f5f7] p-3 text-xs text-[#515154]">
                          <strong className="text-[#1d1d1f]">Creator reply:</strong> {rev.sellerReply}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Right Purchase Sidebar */}
          <div className="space-y-6 lg:col-span-5">
            <Card className="p-6 sm:p-7 space-y-5 sticky top-24">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{template.platform}</Badge>
                <Badge variant="outline">{template.deliveryType}</Badge>
                <Badge variant="secondary">{template.category.name}</Badge>
              </div>

              <div>
                <h1 className="text-3xl font-black tracking-tight text-[#1d1d1f]">
                  {template.title}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#59595e]">
                  {template.summary}
                </p>
              </div>

              <div className="rounded-2xl border border-black/8 bg-[#f5f5f7] p-4">
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-black text-[#1d1d1f]">{priceLabel}</span>
                  {template.compareAtCents && template.compareAtCents > template.priceCents ? (
                    <span className="text-base text-[#59595e] line-through">
                      {formatCents(template.compareAtCents)}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#59595e]">
                  {template.deliveryType === "DOWNLOAD" ? (
                    <>
                      <Download size={14} className="text-[#0077ed]" />
                      <span>Instant ZIP download + Single commercial license</span>
                    </>
                  ) : (
                    <>
                      <Send size={14} className="text-[#0077ed]" />
                      <span>Guided site transfer to your {template.platform} email</span>
                    </>
                  )}
                </p>
              </div>

              <TemplateDetailActions
                templateId={template.id}
                slug={template.slug}
                demoUrl={template.demoUrl}
                priceLabel={priceLabel}
              />

              <div className="border-t border-black/8 pt-4 text-xs text-[#59595e] space-y-1.5">
                <p>Sales: {template.salesCount} · Version: {template.latestVersion?.version ?? "1.0.0"}</p>
                {template.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {template.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[11px] font-medium text-[#515154]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Seller Card */}
              <div className="rounded-2xl border border-black/8 p-4 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0077ed]">
                  Created By
                </p>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Link
                      href={`/sellers/${template.seller.handle}`}
                      className="text-base font-bold text-[#1d1d1f] hover:text-[#0077ed]"
                    >
                      {template.seller.displayName}
                    </Link>
                    <p className="text-xs text-[#59595e]">@{template.seller.handle}</p>
                  </div>
                  <Link
                    href={`/sellers/${template.seller.handle}`}
                    className="rounded-full border border-black/15 px-3.5 py-1.5 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7]"
                  >
                    View Profile
                  </Link>
                </div>
                {template.seller.bio ? (
                  <p className="line-clamp-2 text-xs text-[#59595e]">{template.seller.bio}</p>
                ) : null}
              </div>
            </Card>
          </div>
        </div>
      </section>
    </article>
  );
}
