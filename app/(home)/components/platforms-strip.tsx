const platforms = [
  { name: "Squarespace", tag: "Circle Partner" },
  { name: "WordPress", tag: "Custom Themes" },
  { name: "Shopify", tag: "E-Commerce" },
  { name: "Wix", tag: "Business Sites" },
  { name: "Webflow", tag: "Interactions" },
  { name: "Custom Code", tag: "Next.js & APIs" },
];

export function PlatformsStrip() {
  return (
    <section
      className="w-full border-y border-black/[0.06] bg-white py-6"
      aria-label="Platforms and technologies we build with"
    >
      <div className="site-container flex flex-wrap items-center justify-between gap-6 tablet:justify-center mobile:justify-center mobile:gap-4">
        <span className="text-[12px] font-bold uppercase tracking-[0.18em] text-[#59595E] shrink-0">
          We Build On
        </span>
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 mobile:gap-x-4">
          {platforms.map((platform) => (
            <div key={platform.name} className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-[#0062C4]" />
              <span className="text-[15px] font-bold tracking-tight text-[#1D1D1F]">
                {platform.name}
              </span>
              <span className="hidden text-[11px] font-medium text-[#59595E] sm:inline">
                {platform.tag}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
