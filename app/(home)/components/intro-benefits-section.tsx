import Link from "next/link";
import { Layout, Search, Zap, ShieldCheck } from "lucide-react";

const benefits = [
  {
    icon: Layout,
    title: "Multi-CMS & Custom Design",
    description:
      "Bespoke websites crafted on Squarespace, WordPress, Shopify, Wix, Webflow, or custom code — tailored to your brand.",
  },
  {
    icon: Search,
    title: "Technical SEO Built-In",
    description:
      "Search engine optimization engineered from day one for stronger Google rankings, AI search readiness, and organic growth.",
  },
  {
    icon: Zap,
    title: "Lightning Speed",
    description:
      "Optimized asset loading, clean architecture, and zero layout shift for a smooth, responsive user experience.",
  },
  {
    icon: ShieldCheck,
    title: "Dedicated Agency Support",
    description:
      "From domain setup and payment gateways to ongoing maintenance — everything handled smoothly under one roof.",
  },
];

export function IntroBenefitsSection() {
  return (
    <section className="relative overflow-hidden bg-[#fff] py-24 md:py-28 mobile:py-16">
      <svg width="0" height="0" className="absolute opacity-0 pointer-events-none">
        <defs>
          <linearGradient id="appleGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2997FF" />
            <stop offset="35%" stopColor="#A855F7" />
            <stop offset="70%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#FF9500" />
          </linearGradient>
        </defs>
      </svg>

      <div className="pointer-events-none absolute left-1/2 top-0 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(39,97,235,0.06)_0%,rgba(0,0,0,0)_70%)] blur-[140px]" />

      <div className="site-container relative z-10">
        <div className="mx-auto max-w-[800px] text-center">
          <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.25em] text-[#2761EB]">
            Web Agency · Development · SEO
          </p>
          <h2 className="gradient-heading mb-6 text-[36px] font-extrabold tracking-tight sm:text-[44px] md:text-[52px] leading-[1.08]">
            Modern Web Design + Software Engineering
          </h2>
          <p className="mx-auto mb-14 max-w-[680px] text-[18px] leading-[1.6] text-[#515154]">
            Whether you need a crisp CMS website today or scalable custom software tomorrow, our agency delivers clean design, technical SEO, and dependable support under one roof.
          </p>
        </div>

        <div className="mt-8 grid w-full grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <div
                key={benefit.title}
                className="group relative flex min-h-[270px] w-full flex-col justify-between rounded-[12px] border border-black/[0.08] bg-[#F5F5F7] p-8 transition-all duration-300 hover:border-[#2761EB]/40 hover:bg-white hover:shadow-[0_20px_40px_rgba(0,0,0,0.05)]"
              >
                <div>
                  <div className="relative mb-6 inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] bg-white p-3.5 shadow-[0_4px_14px_rgba(0,0,0,0.05)] border border-black/[0.04]">
                    <span className="absolute inset-0 -z-10 rounded-2xl bg-[radial-gradient(circle,#2997FF_0%,#EC4899_50%,transparent_100%)] opacity-20 blur-md transition-opacity duration-300 group-hover:opacity-45" />
                    <Icon
                      className="h-7 w-7 transition-transform duration-300 ease-out group-hover:rotate-6 group-hover:scale-110"
                      style={{ stroke: "url(#appleGradient)" }}
                    />
                  </div>

                  <h3 className="gradient-heading mb-3 text-[20px] font-bold tracking-tight">
                    {benefit.title}
                  </h3>
                  <p className="text-[15px] leading-[1.65] text-[#6E6E73]">
                    {benefit.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-14 text-center">
          <Link
            href="/services"
            className="inline-flex items-center justify-center rounded-full bg-[#0077ED] px-9 py-4 text-[15px] font-semibold text-white transition-all hover:bg-[#0062C4] hover:shadow-md"
          >
            EXPLORE OUR SERVICES
          </Link>
        </div>
      </div>
    </section>
  );
}
