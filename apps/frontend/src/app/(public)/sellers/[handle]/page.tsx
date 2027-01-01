import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Star } from "lucide-react";
import { formatCents } from "@looksbay/shared";
import { Badge, Button, Card } from "@looksbay/ui";
import { apiClient } from "@/lib/api-client";
import type { PublicTemplateItem } from "@/features/catalog/types";

export const dynamic = "force-dynamic";

interface PublicSellerResponse {
  seller: {
    id: string;
    handle: string;
    displayName: string;
    bio: string | null;
    website: string | null;
    portfolioUrl: string | null;
    avgRating: number;
    totalSales: number;
  };
  templates: {
    items: PublicTemplateItem[];
  };
}

type Props = {
  params: Promise<{ handle: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  return {
    title: `@${handle} — Creator Profile | Looksbay`,
    alternates: { canonical: `/sellers/${handle}` },
  };
}

export default async function SellerPublicPage({ params }: Props) {
  const { handle } = await params;

  let data: PublicSellerResponse;
  try {
    data = await apiClient<PublicSellerResponse>(
      `/api/v1/sellers/${encodeURIComponent(handle)}?pageSize=50`,
      { cache: "no-store" }
    );
  } catch {
    notFound();
  }

  const { seller, templates } = data;

  return (
    <div className="min-h-screen bg-white pb-20">
      <section className="border-b border-black/6 bg-[#f5f5f7] py-14">
        <div className="site-container flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-[#0077ed]">
              Verified Creator · @{seller.handle}
            </p>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#1d1d1f]">
              {seller.displayName}
            </h1>
            {seller.bio ? <p className="text-sm leading-relaxed text-[#59595e]">{seller.bio}</p> : null}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Card className="px-5 py-3 text-center">
              <p className="text-xs text-[#59595e]">Avg Rating</p>
              <p className="mt-0.5 flex items-center justify-center gap-1 text-lg font-extrabold text-[#1d1d1f]">
                <Star size={15} className="fill-amber-400 text-amber-400" />
                {seller.avgRating.toFixed(1)}
              </p>
            </Card>
            <Card className="px-5 py-3 text-center">
              <p className="text-xs text-[#59595e]">Total Sales</p>
              <p className="mt-0.5 text-lg font-extrabold text-[#1d1d1f]">{seller.totalSales}</p>
            </Card>
            {seller.website ? (
              <a href={seller.website} target="_blank" rel="noopener noreferrer">
                <Button variant="outline">
                  Website
                  <ExternalLink size={14} />
                </Button>
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <section className="site-container pt-10">
        <h2 className="mb-6 text-xl font-extrabold text-[#1d1d1f]">
          Published Templates ({templates.items.length})
        </h2>

        {templates.items.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[#59595e]">
            This seller has not published any templates yet.
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {templates.items.map((tpl) => (
              <Card key={tpl.id} className="overflow-hidden flex flex-col justify-between">
                <Link href={`/templates/${tpl.slug}`} className="block bg-[#f5f5f7] p-4">
                  <div className="aspect-[16/10] overflow-hidden rounded-xl bg-white">
                    <img
                      src={tpl.media[0]?.url || "/images/service-templates.jpg"}
                      alt={tpl.title}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                </Link>
                <div className="p-5 space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{tpl.platform}</Badge>
                    <Badge variant="outline">{tpl.deliveryType}</Badge>
                  </div>
                  <Link href={`/templates/${tpl.slug}`} className="block text-lg font-bold text-[#1d1d1f] hover:text-[#0077ed]">
                    {tpl.title}
                  </Link>
                  <p className="text-sm text-[#59595e] line-clamp-2">{tpl.summary}</p>
                  <div className="pt-2 flex items-center justify-between">
                    <span className="text-base font-extrabold text-[#1d1d1f]">
                      {tpl.priceCents === 0 ? "Free" : formatCents(tpl.priceCents)}
                    </span>
                    <Link href={`/templates/${tpl.slug}`}>
                      <Button size="sm">View</Button>
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
