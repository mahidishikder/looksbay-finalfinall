"use client";

import { useState, useEffect } from "react";
import { ArrowLeft, ArrowRight, Star, ExternalLink, BadgeCheck } from "lucide-react";

const testimonials = [
  {
    company: "sandatrust.com",
    companyUrl: "https://www.sandatrust.com",
    quote:
      "Their work is always stellar and it’s why I continue to frequent their service. My trust fund www.sandatrust.com has been transformed from a “do it yourself” project to a state of the art finance organization online. Definitely coming back for more!",
    author: "hcotman",
    country: "United States",
    meta: "Verified Fiverr Client · 5.0★",
    initial: "H",
    bgColor: "bg-[#E0F2FE]",
    avatarBg: "bg-[#0077ED]",
  },
  {
    company: "Page Rebuilds & Speed Tuning",
    quote:
      "Fast, responsive, and communicated clearly at every step. Took on a detailed list of Squarespace updates, from page rebuilds and accessibility fixes to performance tuning, and kept working until the results were where they needed to be.",
    author: "dianaj2020",
    country: "United States",
    meta: "Verified Fiverr Client · 5.0★",
    initial: "D",
    bgColor: "bg-[#FEF08A]",
    avatarBg: "bg-[#1D1D1F]",
  },
  {
    company: "Multi-Project Repeat Client",
    quote:
      "This is the 4th or 5th project they have done for me. They are the only team I turn to when creating websites and marketing material.",
    author: "hkrantz4263",
    country: "United States",
    meta: "Verified Repeat Client · 5.0★",
    initial: "H",
    bgColor: "bg-[#FCE7F3]",
    avatarBg: "bg-[#DB2777]",
  },
  {
    company: "First-Time Launch & Guidance",
    quote:
      "Working with the team has been an inspiring and reassuring experience — highly recommended! Patient, thorough, wonderfully adaptable, and handled every change with ease throughout the creative process.",
    author: "studio_rosie",
    country: "United Kingdom",
    meta: "Verified Fiverr Client · 5.0★",
    initial: "S",
    bgColor: "bg-[#EDE9FE]",
    avatarBg: "bg-[#7C3AED]",
  },
  {
    company: "Client Referral & Full Build",
    quote:
      "Unbelievable!! I would definitely use them again and already referred them to some of my friends!",
    author: "Latonya B",
    country: "Canada",
    meta: "Verified Fiverr Client · 5.0★",
    initial: "L",
    bgColor: "bg-[#DCFCE7]",
    avatarBg: "bg-[#059669]",
  },
  {
    company: "Fast Delivery & Clear Process",
    quote:
      "Excellent communication. Speed. Clear deliverables. No nonsense. Consistency, timely, thorough, and easy to work with.",
    author: "wjlanier16",
    country: "Mexico",
    meta: "Verified Repeat Client · 5.0★",
    initial: "W",
    bgColor: "bg-[#FFEDD5]",
    avatarBg: "bg-[#EA580C]",
  },
  {
    company: "Organization Website Network",
    quote:
      "Exceptional talent! Highly competent, easy to talk to, and provided work beyond my expectations. The value they added to a network of websites for my organization is absolutely priceless.",
    author: "hcotman",
    country: "United States",
    meta: "Verified Repeat Client · 5.0★",
    initial: "H",
    bgColor: "bg-[#E0F2FE]",
    avatarBg: "bg-[#0077ED]",
  },
  {
    company: "Dedicated Design Support",
    quote:
      "Thank you so much for the amazing work you’ve done. I absolutely love my website! Incredibly patient, dedicated, and professional throughout the entire process.",
    author: "hodanali851",
    country: "United States",
    meta: "Verified Fiverr Client · 5.0★",
    initial: "H",
    bgColor: "bg-[#FCE7F3]",
    avatarBg: "bg-[#DB2777]",
  },
  {
    company: "Ongoing Website Partner",
    quote:
      "Everything they have done for us has been excellent and we plan on more projects coming up soon. Everything looks perfect.",
    author: "liftwarrior",
    country: "United States",
    meta: "Verified Repeat Client · 5.0★",
    initial: "L",
    bgColor: "bg-[#DCFCE7]",
    avatarBg: "bg-[#059669]",
  },
];

export function TestimonialsSection() {
  const [page, setPage] = useState(0);
  const [perView, setPerView] = useState(3);

  useEffect(() => {
    const update = () => {
      if (window.innerWidth <= 560) setPerView(1);
      else if (window.innerWidth <= 800) setPerView(2);
      else setPerView(3);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const totalPages = Math.max(1, Math.ceil(testimonials.length / perView));
  const safePage = Math.min(page, totalPages - 1);
  const visible = testimonials.slice(safePage * perView, safePage * perView + perView);

  const handlePrev = () => setPage((p) => (p - 1 + totalPages) % totalPages);
  const handleNext = () => setPage((p) => (p + 1) % totalPages);

  return (
    <section className="relative overflow-hidden bg-[#FFFFFF] py-24 md:py-32 mobile:py-16" id="testimonials">
      <div className="site-container">
        <div className="mb-14 text-center mobile:mb-10">
          <p className="mb-3 text-[13px] font-semibold uppercase tracking-[0.25em] text-[#005BB5]">
            Verified International Reviews
          </p>
          <h2 className="gradient-heading mb-4 text-[40px] font-extrabold tracking-tight sm:text-[50px] md:text-[58px] leading-[1.05]">
            Reviews that speak volumes.
          </h2>
          <p className="mx-auto max-w-[620px] text-[17px] text-[#515154]">
            Real 5-star feedback from clients across the United States, United Kingdom, Canada, and Mexico — with <strong>100% client satisfaction</strong> across 700+ completed projects.
          </p>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous Testimonial"
            className="absolute -left-5 top-1/2 z-10 hidden -translate-y-1/2 items-center justify-center rounded-full bg-[#1D1D1F] p-3 text-white shadow-lg transition-transform hover:scale-110 lg:flex"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div
            key={safePage}
            className="grid grid-cols-3 gap-6 tablet:grid-cols-2 mobile:grid-cols-1 animate-fade-in"
          >
            {visible.map((item, idx) => (
              <div
                key={`${item.author}-${idx}`}
                className={`flex min-h-[380px] flex-col justify-between rounded-[14px] ${item.bgColor} p-8 text-left transition-all duration-300 hover:shadow-lg`}
              >
                <div>
                  <div className="mb-5 flex items-center justify-between gap-2">
                    {item.companyUrl ? (
                      <a
                        href={item.companyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[16px] font-bold tracking-tight text-[#005BB5] hover:underline"
                      >
                        <span>{item.company}</span>
                        <ExternalLink size={13} />
                      </a>
                    ) : (
                      <div className="text-[16px] font-bold tracking-tight text-[#1D1D1F]">
                        {item.company}
                      </div>
                    )}
                    <BadgeCheck size={18} className="shrink-0 text-[#0077ED]" />
                  </div>

                  <p className="mb-6 text-[15px] sm:text-[16px] leading-[1.6] text-[#1D1D1F]/90 font-medium">
                    “{item.quote}”
                  </p>
                </div>

                <div>
                  <div role="img" className="mb-5 flex items-center gap-1 text-[#1D1D1F]" aria-label="5 out of 5 stars">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current text-[#1D1D1F]" />
                    ))}
                  </div>

                  <div className="flex items-center gap-3.5">
                    <span
                      className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${item.avatarBg} text-[15px] font-bold text-white shadow-sm`}
                    >
                      {item.initial}
                    </span>
                    <div>
                      <h3 className="text-[15px] font-bold text-[#1D1D1F] leading-snug">
                        {item.author} <span className="font-medium text-[#515154]">· {item.country}</span>
                      </h3>
                      <p className="text-[12px] font-medium text-[#515154]">
                        {item.meta}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next Testimonial"
            className="absolute -right-5 top-1/2 z-10 hidden -translate-y-1/2 items-center justify-center rounded-full bg-[#1D1D1F] p-3 text-white shadow-lg transition-transform hover:scale-110 lg:flex"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>

        {/* Dots & Mobile Controls */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous testimonials"
              className="grid size-9 place-items-center rounded-full border border-black/10 bg-white text-[#1D1D1F] transition hover:bg-[#1D1D1F] hover:text-white lg:hidden"
            >
              <ArrowLeft size={16} />
            </button>
            <div className="flex items-center gap-0.5">
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Show reviews page ${idx + 1}`}
                  aria-current={idx === safePage ? "true" : undefined}
                  onClick={() => setPage(idx)}
                  className="grid h-8 min-w-8 place-items-center rounded-full px-1 transition hover:bg-black/5"
                >
                  <span
                    className={`block h-2 rounded-full transition-all ${
                      idx === safePage ? "w-7 bg-[#1D1D1F]" : "w-2 bg-black/25"
                    }`}
                  />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next testimonials"
              className="grid size-9 place-items-center rounded-full border border-black/10 bg-white text-[#1D1D1F] transition hover:bg-[#1D1D1F] hover:text-white lg:hidden"
            >
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
