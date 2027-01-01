import Link from "next/link";
import { Check, MessageCircle, Mail, ShieldCheck, ArrowRight } from "lucide-react";
import { getWhatsAppUrl, getEmailUrl } from "@/app/shared/data/studio-config";

const packages = [
  {
    name: "Template Launch",
    badge: "Fast Start",
    price: "$180",
    note: "Ready-made template, or $580 with full 48h setup",
    description:
      "Ideal for founders and creators who want a polished, mobile-ready site launched quickly without starting from scratch.",
    features: [
      "Premium responsive template license",
      "Optional branding & content setup",
      "Basic on-page SEO & speed tuning",
      "Guided handover video walkthrough",
    ],
    featured: false,
    whatsappMsg:
      "Hi Looksbay Studio! I'm interested in the Template Launch package ($180 / $580 with setup). Please share payment & start details.",
    emailSubject: "Order Request — Template Launch Package",
  },
  {
    name: "Business CMS Website",
    badge: "Most Popular",
    price: "$1,200",
    note: "Starting price · 50% deposit to start, 50% on launch",
    description:
      "Full custom website built on your preferred CMS — Squarespace, WordPress, Shopify, Wix, or Webflow — designed to convert.",
    features: [
      "Custom UI/UX design tailored to your brand",
      "Squarespace, WordPress, Wix, or Shopify build",
      "Technical SEO & Core Web Vitals optimization",
      "WhatsApp, Email, booking & payment setup",
      "30 days post-launch dedicated support",
    ],
    featured: true,
    whatsappMsg:
      "Hi Looksbay Studio! I'd like to book the Business CMS Website package (from $1,200). Please send the timeline & payment link.",
    emailSubject: "Booking & Invoice Request — Business CMS Website",
  },
  {
    name: "Custom Software & E-Commerce",
    badge: "Scale Ready",
    price: "$2,800",
    note: "Starting price · Flexible milestone billing",
    description:
      "Bespoke web apps, custom-coded storefronts, API integrations, and scalable digital systems engineered for ambitious growth.",
    features: [
      "Custom frontend & backend engineering",
      "Advanced Shopify / Stripe / Payment gateways",
      "APIs, dashboards & automation workflows",
      "Priority QA, security & performance tuning",
      "Dedicated project lead & ongoing retainer option",
    ],
    featured: false,
    whatsappMsg:
      "Hi Looksbay Studio! I want to discuss the Custom Software & E-Commerce package (from $2,800). Let's connect!",
    emailSubject: "Invoice & Proposal Request — Custom Software & E-Commerce",
  },
];

export function PackagesSection() {
  return (
    <section className="relative bg-white py-20 md:py-28 mobile:py-14" id="pricing">
      <div className="site-container">
        <div className="mx-auto mb-14 max-w-[740px] text-center mobile:mb-10">
          <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.25em] text-[#2761EB]">
            Simple, Transparent Process
          </p>
          <h2 className="gradient-heading mb-4 text-[36px] font-extrabold leading-[1.08] tracking-tight sm:text-[44px] md:text-[50px] mobile:text-[28px]">
            Clear Packages. Easy Booking &amp; Payment.
          </h2>
          <p className="mx-auto m-0 max-w-[580px] text-[16px] leading-[1.65] text-[#515154]">
            Choose your starting tier and get an instant payment link or invoice via WhatsApp or Email — zero friction, zero surprises.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-7 tablet:grid-cols-1 mobile:grid-cols-1">
          {packages.map((pkg) => (
            <article
              key={pkg.name}
              className={`relative flex flex-col justify-between rounded-[18px] border p-8 transition-all duration-300 mobile:p-6 ${
                pkg.featured
                  ? "border-[#0077ED]/40 bg-[#E8F0FE]/60 shadow-[0_20px_50px_rgba(0,119,237,0.12)]"
                  : "border-black/[0.08] bg-[#F5F5F7] hover:border-[#0077ED]/30 hover:bg-white hover:shadow-[0_14px_34px_rgba(0,0,0,0.06)]"
              }`}
            >
              <div>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                      pkg.featured
                        ? "bg-[#0077ED] text-white"
                        : "bg-white text-[#2761EB] border border-black/[0.06]"
                    }`}
                  >
                    {pkg.badge}
                  </span>
                </div>

                <h3 className="gradient-heading mb-2 text-[24px] font-extrabold tracking-tight">
                  {pkg.name}
                </h3>

                <div className="mb-1 flex items-baseline gap-2">
                  <span className="text-[36px] font-extrabold tracking-tight text-[#1D1D1F]">
                    {pkg.price}
                  </span>
                  <span className="text-[13px] font-semibold text-[#6E6E73]">USD+</span>
                </div>
                <p className="mb-4 text-[12px] font-medium text-[#6E6E73]">{pkg.note}</p>

                <p className="mb-6 text-[14px] leading-[1.6] text-[#515154]">
                  {pkg.description}
                </p>

                <ul className="mb-7 grid list-none gap-2.5 border-t border-black/[0.08] pt-5 pl-0">
                  {pkg.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 text-[14px] text-[#1D1D1F]/90">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#0077ED]/10 text-[#0077ED]">
                        <Check size={12} strokeWidth={2.8} />
                      </span>
                      <span className="leading-[1.45]">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid gap-2.5">
                <a
                  href={getWhatsAppUrl(pkg.whatsappMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-[14px] font-bold text-white transition hover:bg-[#1FB858] shadow-sm"
                >
                  <MessageCircle size={16} />
                  <span>Book &amp; Pay on WhatsApp</span>
                </a>

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={getEmailUrl(
                      pkg.emailSubject,
                      `Hi Looksbay Studio,\n\nI'd like to request an invoice & payment link for the ${pkg.name} package (${pkg.price}+).\n\nProject notes:\n`
                    )}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-black/[0.12] bg-white px-3 text-[12px] font-semibold text-[#1D1D1F] transition hover:border-[#0077ED] hover:text-[#0077ED]"
                  >
                    <Mail size={13} />
                    <span>Email Invoice</span>
                  </a>
                  <Link
                    href={`/contact?project=${encodeURIComponent(pkg.name)}`}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-full bg-[#0077ED] px-3 text-[12px] font-semibold text-white transition hover:bg-[#0062C4]"
                  >
                    <span>Start Online</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Payment Trust Line */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[13px] font-medium text-[#6E6E73]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={16} className="text-[#0077ED]" />
            Safe milestone billing (50% start · 50% delivery)
          </span>
          <span>Cards, Stripe, PayPal, Bank &amp; Mobile Payment invoices available</span>
          <span>Avg. reply under 4 business hours</span>
        </div>
      </div>
    </section>
  );
}
