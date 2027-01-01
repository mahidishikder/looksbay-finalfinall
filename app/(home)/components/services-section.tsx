import Link from "next/link";
import { MessageCircle, Mail } from "lucide-react";
import { getWhatsAppUrl, getEmailUrl } from "@/app/shared/data/studio-config";

const servicesData = [
  {
    cardTitle: "Custom Web Design & CMS",
    description:
      "Tailored websites built on Squarespace, WordPress, Shopify, Wix, or Webflow around your brand identity, services, and conversion goals — mobile-responsive with easy handover.",
    href: "/services/bespoke-web-design",
    image: "/images/service-custom-design.jpg",
    whatsappMsg: "Hi Looksbay! I want to ask about Custom Web Design & CMS services.",
  },
  {
    cardTitle: "Custom Code & E-Commerce",
    description:
      "From online stores and payment integrations to custom web apps, CSS/JS engineering, and scalable APIs — built cleanly to grow from startup to full software platform.",
    href: "/services/custom-developer",
    image: "/images/service-templates.jpg",
    whatsappMsg: "Hi Looksbay! I need Custom Development / E-Commerce help.",
  },
  {
    cardTitle: "Technical SEO & AI Search",
    description:
      "Boost organic visibility across Google and modern AI search engines with structured schema, Core Web Vitals optimization, and 90+ PageSpeed tuning.",
    href: "/services/squarespace-seo",
    image: "/images/service-seo.jpg",
    whatsappMsg: "Hi Looksbay! I'd like to boost my site with SEO & speed optimization.",
  },
];

export function ServicesSection() {
  return (
    <section className="relative overflow-hidden bg-[#F5F5F7] py-[100px] mobile:py-[60px]" id="services">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[700px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(39,97,235,0.06)_0%,rgba(0,0,0,0)_70%)] blur-[120px]" />

      <div className="site-container relative z-10">
        <div className="mb-14 text-center mobile:mb-10">
          <p className="mb-2 text-[13px] font-semibold tracking-[0.25em] text-[#2761EB] uppercase">
            MADE FOR YOUR NEXT CHAPTER
          </p>
          <h2 className="gradient-heading mb-0 text-[36px] font-extrabold tracking-tight sm:text-[42px] md:text-[48px] leading-[1.08] mobile:text-[28px]">
            Web Agency Services
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-8 tablet:grid-cols-2 mobile:grid-cols-1 mobile:gap-6">
          {servicesData.map((service) => (
            <article
              key={service.cardTitle}
              className="group flex flex-col justify-between overflow-hidden rounded-[14px] border border-black/[0.08] bg-white transition-all duration-200 hover:border-[#2761EB]/30 hover:shadow-[0_14px_34px_rgba(0,0,0,0.06)]"
            >
              <div>
                <div className="relative aspect-[16/11] w-full overflow-hidden bg-[#e9ecef]">
                  <img
                    src={service.image}
                    alt={service.cardTitle}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                </div>

                <div className="px-8 pt-7 pb-2 text-center mobile:px-6">
                  <h3 className="gradient-heading mb-3 text-[22px] font-bold tracking-tight">
                    {service.cardTitle}
                  </h3>
                  <p className="m-0 text-[15px] leading-[1.65] text-[#56555d]">
                    {service.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 px-8 pb-8 pt-6 mobile:px-6 mobile:pb-6">
                <Link
                  href={service.href}
                  className="inline-flex items-center justify-center rounded-full bg-[#0077ED] px-7 py-3 text-[13px] font-bold uppercase tracking-[0.05em] text-white transition-all duration-200 hover:bg-[#0062C4] hover:shadow-md"
                >
                  VIEW SERVICE
                </Link>
                <a
                  href={getWhatsAppUrl(service.whatsappMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Message on WhatsApp about ${service.cardTitle}`}
                  title="Chat on WhatsApp"
                  className="grid size-11 place-items-center rounded-full border border-[#25D366]/40 bg-[#25D366]/10 text-[#128C7E] transition-all hover:bg-[#25D366] hover:text-white"
                >
                  <MessageCircle size={18} />
                </a>
                <a
                  href={getEmailUrl(`Inquiry — ${service.cardTitle}`)}
                  aria-label={`Email about ${service.cardTitle}`}
                  title="Email us"
                  className="grid size-11 place-items-center rounded-full border border-black/[0.1] bg-[#F5F5F7] text-[#1D1D1F] transition-all hover:border-[#0077ED] hover:bg-[#0077ED] hover:text-white"
                >
                  <Mail size={17} />
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
