"use client";

import { useState } from "react";
import Link from "next/link";
import { faqs } from "../data";

export function FAQSection() {
  const [openIndexes, setOpenIndexes] = useState<number[]>([0]);
  const allOpen = openIndexes.length === faqs.length;

  const toggleItem = (idx: number) => {
    setOpenIndexes((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const toggleAll = () => {
    setOpenIndexes(allOpen ? [] : faqs.map((_, idx) => idx));
  };

  return (
    <section className="bg-[#FAFAFC] py-24 md:py-32 mobile:py-16" id="faq">
      <div className="site-container">
        <div className="mb-14 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <p className="mb-3 text-[14px] font-semibold uppercase tracking-[0.25em] text-[#2761EB]">
              Good Questions
            </p>
            <h2 className="gradient-heading text-[42px] font-extrabold tracking-tight sm:text-[54px] md:text-[64px] leading-[1.04]">
              Questions? Answers.
            </h2>
          </div>

          <div className="shrink-0 pb-1">
            <button
              type="button"
              onClick={toggleAll}
              className="inline-flex items-center gap-2 text-[15px] font-semibold text-[#2761EB] hover:underline"
            >
              <span>{allOpen ? "Collapse all" : "Expand all"}</span>
              <span aria-hidden="true">{allOpen ? "−" : "+"}</span>
            </button>
          </div>
        </div>

        <div className="border-t border-black/10">
          {faqs.map(([question, answer], idx) => {
            const isOpen = openIndexes.includes(idx);
            return (
              <div
                className="border-b border-black/10 py-7 transition-colors duration-200"
                key={question}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleItem(idx)}
                  className="flex w-full items-center justify-between gap-8 text-left text-[21px] sm:text-[24px] md:text-[26px] font-bold tracking-tight text-[#1D1D1F] hover:text-[#2761EB] transition-colors"
                >
                  <span className="leading-[1.25]">{question}</span>
                  <span
                    className={`shrink-0 text-2xl leading-none transition-transform duration-200 ${
                      isOpen ? "rotate-45 text-[#1D1D1F]" : "text-[#86868B]"
                    }`}
                    aria-hidden="true"
                  >
                    +
                  </span>
                </button>
                {isOpen && (
                  <p className="mb-0 mt-5 max-w-[1200px] text-[17px] sm:text-[18px] leading-[1.65] text-[#515154] animate-fade-in">
                    {answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-14 text-left text-[17px] font-normal text-[#6E6E73]">
          Still have questions?{" "}
          <Link className="font-semibold text-[#2761EB] hover:underline" href="/contact">
            Let’s talk.
          </Link>
        </p>
      </div>
    </section>
  );
}
