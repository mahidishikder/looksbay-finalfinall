import { Suspense } from "react";
import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { FacebookIcon, InstagramIcon, LinkedinIcon } from "@/app/shared/components/social-icons";
import { PageIntro } from "@/app/shared/components/site-components";
import { STUDIO_CONTACT, getWhatsAppUrl } from "@/app/shared/data/studio-config";
import InquiryForm from "./components/inquiry-form";

const description =
  "A custom website, multi-CMS migration, software build, or a quick question. Message us on WhatsApp, email us, or send your brief below.";

export const metadata: Metadata = {
  title: "Contact — Looksbay Web Agency",
  description,
  alternates: {
    canonical: "/contact",
  },
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-white">
      <PageIntro
        gradientTitle="Start A Conversation."
        secondaryTitle="Let’s Talk About What’s Next."
        description={description}
      />
      <section className="w-full bg-[#FFFFFF] py-12 desktop:py-16 pb-[82px] mobile:py-8 mobile:pb-[54px]">
        <div className="mx-auto grid w-[min(1100px,calc(100%_-_48px))] grid-cols-1 gap-6 mobile:w-[calc(100%_-_36px)]">
          <div className="grid grid-cols-3 gap-6 rounded-[16px] border border-black/[0.08] bg-[#F5F5F7] p-7 tablet:grid-cols-1 mobile:grid-cols-1 mobile:p-5 shadow-sm">
            <div className="grid gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">Direct Email</span>
              <a className="text-[17px] font-semibold text-[#0077ED] transition-colors hover:text-[#0066CC]" href={`mailto:${STUDIO_CONTACT.email}`}>
                {STUDIO_CONTACT.email}
              </a>
            </div>
            <div className="grid gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">Instant WhatsApp</span>
              <a
                className="inline-flex items-center gap-2 text-[17px] font-semibold text-[#128C7E] transition-colors hover:text-[#075E54]"
                href={getWhatsAppUrl("Hi Looksbay Studio! I want to discuss a project.")}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={18} />
                <span>{STUDIO_CONTACT.whatsappDisplay}</span>
              </a>
            </div>
            <div className="grid gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">We’re A Remote-First Agency</span>
              <div className="flex items-center gap-2.5 mt-0.5">
                <a
                  href={STUDIO_CONTACT.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="grid size-9 place-items-center rounded-full bg-white border border-black/[0.08] text-[#1D1D1F] transition-all hover:bg-[#0077ED] hover:text-white hover:border-[#0077ED] shadow-sm"
                >
                  <InstagramIcon size={17} />
                </a>
                <a
                  href={STUDIO_CONTACT.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="grid size-9 place-items-center rounded-full bg-white border border-black/[0.08] text-[#1D1D1F] transition-all hover:bg-[#0077ED] hover:text-white hover:border-[#0077ED] shadow-sm"
                >
                  <FacebookIcon size={17} />
                </a>
                <a
                  href={STUDIO_CONTACT.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="grid size-9 place-items-center rounded-full bg-white border border-black/[0.08] text-[#1D1D1F] transition-all hover:bg-[#0077ED] hover:text-white hover:border-[#0077ED] shadow-sm"
                >
                  <LinkedinIcon size={17} />
                </a>
              </div>
            </div>
          </div>
          <Suspense fallback={null}>
            <InquiryForm />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
