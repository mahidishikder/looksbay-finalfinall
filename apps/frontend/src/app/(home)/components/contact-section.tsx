import InquiryForm from "@/app/(pages)/contact/components/inquiry-form";
import { MessageCircle, Mail, Calendar } from "lucide-react";
import { STUDIO_CONTACT, getWhatsAppUrl, getEmailUrl } from "@/app/shared/data/studio-config";

export function ContactSection() {
  return (
    <section className="relative overflow-hidden bg-[#FFFFFF] py-16 desktop:py-20" id="contact">
      <div className="site-container">
        <div className="mb-8 text-left">
          <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.22em] text-[#005BB5]">
            Easy Direct Contact
          </p>
          <h2 className="gradient-heading text-[32px] sm:text-[40px] font-extrabold tracking-tight">
            Contact Us
          </h2>
        </div>

        {/* 1-Click Direct WhatsApp / Email / Book Call Cards */}
        <div className="mb-8 grid grid-cols-3 gap-4 tablet:grid-cols-1 mobile:grid-cols-1">
          <a
            href={getWhatsAppUrl("Hi Looksbay Studio! I'd like to discuss a website or software project.")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 rounded-[14px] border border-[#25D366]/30 bg-[#E8F8EE]/60 p-5 transition hover:border-[#25D366] hover:bg-[#E8F8EE]"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#0D7A6B] text-white shadow-sm">
              <MessageCircle size={20} />
            </span>
            <div className="min-w-0">
              <strong className="block text-[15px] font-bold text-[#1D1D1F]">Chat on WhatsApp</strong>
              <span className="block truncate text-[13px] text-[#515154]">{STUDIO_CONTACT.whatsappDisplay}</span>
            </div>
          </a>

          <a
            href={getEmailUrl("New Project Inquiry — Looksbay Studio")}
            className="flex items-center gap-4 rounded-[14px] border border-black/[0.08] bg-[#F5F5F7] p-5 transition hover:border-[#005BB5]/40 hover:bg-[#E8F0FE]/60"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#0062C4] text-white shadow-sm">
              <Mail size={19} />
            </span>
            <div className="min-w-0">
              <strong className="block text-[15px] font-bold text-[#1D1D1F]">Send an Email</strong>
              <span className="block truncate text-[13px] text-[#515154]">{STUDIO_CONTACT.email}</span>
            </div>
          </a>

          <a
            href={STUDIO_CONTACT.calendlyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 rounded-[14px] border border-black/[0.08] bg-[#F5F5F7] p-5 transition hover:border-[#005BB5]/40 hover:bg-[#E8F0FE]/60"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#1D1D1F] text-white shadow-sm">
              <Calendar size={19} />
            </span>
            <div className="min-w-0">
              <strong className="block text-[15px] font-bold text-[#1D1D1F]">Book a Discovery Call</strong>
              <span className="block truncate text-[13px] text-[#515154]">Reply {STUDIO_CONTACT.responseTime.toLowerCase()}</span>
            </div>
          </a>
        </div>

        <div className="w-full">
          <InquiryForm />
        </div>
      </div>
    </section>
  );
}
