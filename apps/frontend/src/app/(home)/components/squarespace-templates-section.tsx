import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatCents } from "@looksbay/shared";
import { apiClient } from "@/lib/api-client";

interface PublicTemplateCardItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  priceCents: number;
  compareAtCents: number | null;
  demoUrl: string | null;
  platform: string;
  media: { url: string; alt: string | null }[];
}

const FALLBACK_TEMPLATES: PublicTemplateCardItem[] = [
  {
    id: "perfectionist",
    slug: "perfectionist",
    title: "Perfectionist",
    summary: "Designer & Studio Template",
    priceCents: 18000,
    compareAtCents: 22500,
    demoUrl: "https://perfectionist-template.squarespace.com",
    platform: "SQUARESPACE",
    media: [
      {
        url: "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/efd626fb-6145-4420-915b-81b7633b5070/perfectionist-squarespace-template.png?format=1000w",
        alt: "Perfectionist Squarespace template demo",
      },
    ],
  },
  {
    id: "launchday",
    slug: "launchday",
    title: "Launchday",
    summary: "Startup & Sales Template",
    priceCents: 18000,
    compareAtCents: 22500,
    demoUrl: "https://launchday-template.squarespace.com",
    platform: "SQUARESPACE",
    media: [
      {
        url: "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/fd0aff35-a3ae-40de-9979-d61848e5b68f/launchday-squarespace-template.png?format=1000w",
        alt: "Launchday Squarespace template demo",
      },
    ],
  },
  {
    id: "good-vibes",
    slug: "good-vibes",
    title: "Good Vibes",
    summary: "Wellness & Coaching Template",
    priceCents: 18000,
    compareAtCents: 22500,
    demoUrl: "https://goodvibes-template.squarespace.com",
    platform: "SQUARESPACE",
    media: [
      {
        url: "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/c856ab54-ce43-402d-ba25-383e0d7e685a/good-vibes-squarespace-template.png?format=1000w",
        alt: "Good Vibes Squarespace template demo",
      },
    ],
  },
];

export async function SquarespaceTemplatesSection() {
  let featured = FALLBACK_TEMPLATES;
  try {
    const res = await apiClient<PublicTemplateCardItem[]>(
      "/api/v1/templates?featured=true&pageSize=3",
      { next: { revalidate: 60 } }
    );
    if (res.length > 0) {
      featured = res.slice(0, 3);
    }
  } catch {
    // Fallback used if API isn't running during static build
  }

  return (
    <section className="relative w-full bg-[#F5F5F7] py-16 md:py-22">
      <div className="site-container">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[600px]">
            <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.22em] text-[#005BB5]">
              Need To Launch Faster?
            </p>
            <h2 className="gradient-heading mb-2 text-[32px] font-extrabold tracking-tight sm:text-[40px] leading-[1.1]">
              Ready-Made Templates
            </h2>
            <p className="m-0 text-[15px] leading-[1.6] text-[#6E6E73]">
              Alongside custom agency builds, browse our curated marketplace of ready-to-launch Squarespace, Next.js, and WordPress templates.
            </p>
          </div>

          <Link
            href="/templates"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#005BB5]/30 bg-white px-6 py-2.5 text-[14px] font-bold text-[#005BB5] transition hover:bg-[#0050A3] hover:text-white shrink-0"
          >
            <span>Browse All Templates</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-6 tablet:grid-cols-2 mobile:grid-cols-1">
          {featured.map((demo) => {
            const thumb = demo.media[0]?.url || "/images/service-templates.jpg";
            return (
              <article
                key={demo.slug}
                className="group relative flex flex-col items-center justify-between overflow-hidden rounded-[16px] border border-black/[0.05] bg-white pb-7 text-center shadow-sm transition-all duration-300 hover:shadow-md"
              >
                <Link href={`/templates/${demo.slug}`} className="w-full p-5 pb-4 mobile:p-4">
                  <div className="aspect-[16/11] w-full overflow-hidden rounded-[10px] bg-[#F5F5F7]">
                    <img
                      className="h-full w-full rounded-[10px] object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                      src={thumb}
                      alt={demo.media[0]?.alt || demo.title}
                      loading="lazy"
                    />
                  </div>
                </Link>

                <div className="z-10 flex flex-col items-center px-4">
                  <span className="text-[16px] font-bold text-[#1D1D1F] leading-snug">
                    {demo.title}
                  </span>
                  <span className="mt-1 line-clamp-1 text-[13px] text-[#6E6E73]">
                    {demo.summary}
                  </span>
                  <div className="mt-1.5 mb-4 flex items-center justify-center gap-2">
                    <span className="text-base font-bold text-[#1D1D1F]">
                      {formatCents(demo.priceCents)}
                    </span>
                    {demo.compareAtCents ? (
                      <span className="text-sm text-[#59595E] line-through">
                        {formatCents(demo.compareAtCents)}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-center gap-2.5">
                    <Link
                      href={`/templates/${demo.slug}`}
                      className="inline-flex items-center justify-center rounded-full bg-[#0062C4] px-5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#0050A3]"
                    >
                      View Details
                    </Link>
                    {demo.demoUrl ? (
                      <a
                        href={demo.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center rounded-full border border-black/15 px-4 py-2 text-[12px] font-semibold text-[#1D1D1F] transition-colors hover:bg-[#f5f5f7]"
                      >
                        Live Demo
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FeaturedProjectSection() {
  return (
    <section className="relative isolate overflow-hidden bg-[#E8F0FE] py-16 md:py-20 mobile:py-12">
      <div className="site-container grid min-h-[540px] grid-cols-[0.88fr_1.12fr] items-center gap-12 tablet:min-h-0 tablet:grid-cols-1 tablet:gap-10 mobile:grid-cols-1 mobile:gap-8">
        <div className="relative z-10 max-w-[560px]">
          <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.2em] text-[#005BB5]">
            Featured Agency Case Study
          </p>
          <h2 className="gradient-heading mb-5 mt-0 text-[clamp(34px,3.8vw,54px)] font-bold leading-[1.08] tracking-[-.035em]">
            A digital home for a brand with a story to tell.
          </h2>
          <p className="mb-8 mt-0 max-w-[500px] text-[17px] leading-[1.7] text-[#515154]">
            Custom design, clean front-end engineering, and a fast CMS experience built around what makes this business convert.
          </p>
          <Link
            href="/portfolio"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#0062C4] px-8 text-[14px] font-bold tracking-[0.06em] text-white transition-colors hover:bg-[#0050A3] shadow-md shadow-blue-500/20"
          >
            VIEW THE PROJECT
          </Link>
        </div>

        <Link
          href="/portfolio"
          className="relative z-10 flex items-center justify-center tablet:min-h-[400px] mobile:min-h-0"
          aria-label="View featured web design project"
        >
          <img
            className="block h-auto max-h-[540px] w-full max-w-[800px] object-contain drop-shadow-[0_28px_44px_rgba(0,0,0,0.18)] tablet:max-h-[460px] mobile:max-h-none"
            src="https://images.squarespace-cdn.com/content/v1/5fac4b921ca05f08cb315e40/aca0393c-c69a-4de3-b6c1-be097ee06ef8/Squarespace+Web+Designer%2C+Squarespace+Designer%2C+Squarespace+Website+Designer%2C+Freelance+Squarespace+Web+Designer%2C+Website+Designer+Squarespace%2C+Web+Designer+Squarespace%2C+Best+Squarespace+Designers%2C+Web+Design+Squarespace%2C+Website+Design+Squarespace?format=1500w"
            alt="Website design displayed on desktop and tablet screens"
            loading="lazy"
          />
        </Link>
      </div>
    </section>
  );
}
