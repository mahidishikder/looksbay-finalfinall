import Link from "next/link";
import { ArrowRight, Check, MessageCircle, Mail, Award, Globe2 } from "lucide-react";
import { STUDIO_CONTACT, getWhatsAppUrl, getEmailUrl } from "@/app/shared/data/studio-config";

export function AgencySection() {
  return (
    <section className="bg-white py-[90px] mobile:py-[55px]" id="team">
      <div className="site-container space-y-14">
        {/* Top Split: Team Showcase */}
        <div className="grid grid-cols-[1.05fr_0.95fr] items-center gap-12 tablet:grid-cols-1 tablet:gap-10 mobile:grid-cols-1 mobile:gap-8">
          <div className="relative overflow-hidden rounded-[20px] border border-black/10 bg-[#0A0A0C] shadow-[0_20px_45px_rgba(0,0,0,0.14)]">
            <div className="relative aspect-[16/11] w-full min-h-[380px] tablet:min-h-[340px] mobile:min-h-[260px]">
              <img
                src="/images/looksbay-team.jpg"
                alt="Looksbay Dedicated Web Agency Team"
                className="h-full w-full object-cover object-center select-none"
                loading="lazy"
              />
              <div className="absolute bottom-5 left-5 flex flex-wrap gap-2.5 mobile:bottom-3 mobile:left-3">
                <div className="rounded-[12px] bg-black/85 px-4 py-2.5 backdrop-blur-md border border-white/10 shadow-lg mobile:px-3 mobile:py-2">
                  <span className="block text-2xl font-extrabold text-[#2997FF] leading-none mobile:text-lg">
                    {STUDIO_CONTACT.projectsCompleted}
                  </span>
                  <span className="text-[10px] font-medium text-white/80 uppercase tracking-wider">
                    Projects Completed
                  </span>
                </div>
                <div className="rounded-[12px] bg-black/85 px-4 py-2.5 backdrop-blur-md border border-white/10 shadow-lg mobile:px-3 mobile:py-2">
                  <span className="block text-2xl font-extrabold text-emerald-400 leading-none mobile:text-lg">
                    {STUDIO_CONTACT.clientSatisfaction}
                  </span>
                  <span className="text-[10px] font-medium text-white/80 uppercase tracking-wider">
                    Client Satisfaction
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center">
            <div className="mb-5">
              <img
                src="/images/squarespace-circle-member.png"
                alt="Squarespace Circle Member"
                className="h-14 tablet:h-16 desktop:h-16 w-auto object-contain select-none mobile:h-11"
              />
            </div>

            <h2 className="gradient-heading mb-3 text-[clamp(26px,2.8vw,34px)] font-bold leading-[1.18] tracking-[-0.025em]">
              A Growing Web Agency &amp; Software Team You Can Rely On.
            </h2>

            <p className="mb-3 text-[15px] leading-[1.7] text-[#2c2d30]">
              At Looksbay, you work directly with an experienced team of web designers, developers, and technical SEO specialists — serving clients across the <strong>United States, United Kingdom, Canada</strong>, and worldwide on Squarespace, WordPress, Shopify, Wix, Webflow, and custom web applications.
            </p>
            <p className="mb-5 text-[14px] leading-[1.65] text-muted">
              We’re building Looksbay for the long run: clean engineering, transparent communication on WhatsApp &amp; Email, and digital products built to scale with your business.
            </p>

            <ul className="mb-6 grid list-none gap-3 border-y border-line/80 py-4 pl-0">
              <li className="flex items-start gap-2.5 text-sm text-[#2c2d30]">
                <div className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#eef5ff] text-[#005BB5]">
                  <Check size={12} strokeWidth={2.5} />
                </div>
                <span className="leading-[1.5]">
                  <strong className="font-semibold text-ink">Multi-CMS &amp; Partner Perks: </strong>
                  <span className="text-muted">Squarespace Circle perks (6-month trial + 20% off annual plans) plus WordPress, Shopify &amp; Wix expertise.</span>
                </span>
              </li>
              <li className="flex items-start gap-2.5 text-sm text-[#2c2d30]">
                <div className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#eef5ff] text-[#005BB5]">
                  <Check size={12} strokeWidth={2.5} />
                </div>
                <span className="leading-[1.5]">
                  <strong className="font-semibold text-ink">Custom Code &amp; Scalability: </strong>
                  <span className="text-muted">Tailored CSS/JS, custom dashboards, payment integrations, and clean software foundations.</span>
                </span>
              </li>
              <li className="flex items-start gap-2.5 text-sm text-[#2c2d30]">
                <div className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#eef5ff] text-[#005BB5]">
                  <Check size={12} strokeWidth={2.5} />
                </div>
                <span className="leading-[1.5]">
                  <strong className="font-semibold text-ink">Direct Support &amp; Handover: </strong>
                  <span className="text-muted">Technical SEO built-in, easy milestone billing, and fast direct replies on WhatsApp or Email.</span>
                </span>
              </li>
            </ul>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={getWhatsAppUrl("Hi Looksbay Studio! I want to talk with your team about a project.")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0D7A6B] px-6 text-[14px] font-bold text-white transition hover:bg-[#0A6256] shadow-sm"
              >
                <MessageCircle size={16} />
                <span>Chat on WhatsApp</span>
              </a>
              <Link
                href="/portfolio"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-black/10 bg-white px-6 text-[14px] font-semibold text-ink transition hover:bg-paper"
              >
                <span>View our projects</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>

        {/* Founder Spotlight Card (Real Photo & Credentials for E-E-A-T & Client Trust) */}
        <div className="grid grid-cols-[240px_1fr] items-center gap-8 rounded-[24px] border border-black/[0.08] bg-[#F5F5F7] p-8 shadow-[0_12px_36px_rgba(0,0,0,0.04)] tablet:grid-cols-[180px_1fr] mobile:grid-cols-1 mobile:p-6 mobile:text-center">
          <div className="mx-auto aspect-square w-[220px] overflow-hidden rounded-[20px] border border-black/[0.08] bg-white shadow-sm tablet:w-[170px] mobile:w-[160px]">
            <img
              src="/images/founder-mahidi.jpg"
              alt="MD Mahidi Hasan — Founder & Lead Web Developer at Looksbay Studio"
              className="h-full w-full object-cover object-top"
              loading="lazy"
            />
          </div>

          <div className="flex flex-col justify-center">
            <div className="mb-2 flex flex-wrap items-center gap-2 mobile:justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0062C4]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#005BB5]">
                <Award size={12} />
                Meet The Founder
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#515154] border border-black/[0.06]">
                <Globe2 size={12} className="text-[#005BB5]" />
                Serving USA, UK, Canada &amp; Worldwide
              </span>
            </div>

            <h3 className="gradient-heading text-[26px] sm:text-[30px] font-extrabold tracking-tight leading-tight">
              {STUDIO_CONTACT.founderName}
            </h3>
            <p className="mt-0.5 mb-3 text-[14px] font-semibold text-[#005BB5]">
              {STUDIO_CONTACT.founderRole} · {STUDIO_CONTACT.founderExperience} Experience
            </p>

            <p className="mb-5 max-w-[700px] text-[15px] leading-[1.68] text-[#515154] mobile:mx-auto">
              I’m a dedicated web developer with 4+ years of hands-on experience designing, rebuilding, and scaling high-performing websites for businesses worldwide. Having delivered <strong>700+ completed projects</strong> with <strong>100% client satisfaction</strong> across Squarespace, WordPress, Shopify, Wix, and custom code, my focus is simple: clean design, fast performance, clear communication, and websites that turn visitors into real paying customers.
            </p>

            <div className="mb-5 flex flex-wrap items-center gap-6 border-y border-black/[0.06] py-3.5 mobile:justify-center">
              <div>
                <span className="block text-[20px] font-extrabold text-[#1D1D1F] leading-none">700+</span>
                <span className="text-[11px] font-medium text-[#6E6E73]">Projects Completed</span>
              </div>
              <div>
                <span className="block text-[20px] font-extrabold text-[#1D1D1F] leading-none">100%</span>
                <span className="text-[11px] font-medium text-[#6E6E73]">Client Satisfaction</span>
              </div>
              <div>
                <span className="block text-[20px] font-extrabold text-[#1D1D1F] leading-none">4+ Yrs</span>
                <span className="text-[11px] font-medium text-[#6E6E73]">Web Dev Experience</span>
              </div>
              <div>
                <span className="block text-[20px] font-extrabold text-[#1D1D1F] leading-none">~1 Hr</span>
                <span className="text-[11px] font-medium text-[#6E6E73]">Avg. Response Time</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 mobile:justify-center">
              <a
                href={getWhatsAppUrl("Hi Mahidi! I'd like to discuss a website or development project with you.")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#0D7A6B] px-5 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#0A6256]"
              >
                <MessageCircle size={15} />
                <span>Message Mahidi on WhatsApp</span>
              </a>
              <a
                href={getEmailUrl("Direct Inquiry for MD Mahidi Hasan — Looksbay Studio")}
                className="inline-flex items-center gap-2 rounded-full border border-black/[0.12] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#1D1D1F] transition hover:border-[#005BB5] hover:text-[#005BB5]"
              >
                <Mail size={14} />
                <span>{STUDIO_CONTACT.email}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
