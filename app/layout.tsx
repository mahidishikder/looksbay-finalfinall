import type { Metadata, Viewport } from "next";
import { SiteShell } from "./shared/components/site-shell";
import { AppProviders } from "./shared/components/app-providers";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#0077ED",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://www.looksbay.com"),
  title: {
    default: "Looksbay — Web Design Agency & Custom Development Studio | USA, UK, Canada",
    template: "%s | Looksbay Web Agency",
  },
  description:
    "Looksbay Studio, founded by MD Mahidi Hasan (4+ years experience, 700+ completed projects, 100% client satisfaction), builds high-converting websites across Squarespace, WordPress, Shopify, Wix, Webflow, and custom code for clients in the USA, UK, Canada & worldwide.",
  keywords: [
    "web design agency USA",
    "custom Squarespace developer",
    "Squarespace expert",
    "WordPress web design agency",
    "Shopify store developer",
    "Wix website designer",
    "Webflow developer",
    "hire web developer USA UK Canada",
    "Squarespace SEO specialist",
    "WordPress to Squarespace migration",
    "premium Squarespace templates",
    "custom web application development",
    "Core Web Vitals speed optimization",
    "remote web agency",
  ],
  authors: [{ name: "MD Mahidi Hasan", url: "https://www.looksbay.com" }],
  creator: "Looksbay Studio",
  publisher: "Looksbay Studio",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "/",
  },
  verification: {
    google: "24-UJb8FG_M7DI4DmrAM8Tfo4qcHWTnc8no86H_i41Q",
  },
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "64x64", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/assets/favicon.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.png",
    apple: "/assets/favicon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://www.looksbay.com",
    siteName: "Looksbay Studio — Squarespace Specialists",
    title: "Looksbay — Premier Squarespace Design, Custom Code & Template Studio",
    description:
      "Bespoke Squarespace 7.1 websites, custom code plugins, 90+ PageSpeed technical SEO, and conversion-ready templates for ambitious brands.",
    images: [
      {
        url: "/looksbay-logo.png",
        width: 1200,
        height: 630,
        alt: "Looksbay Studio — Premier Squarespace Design, Custom Code & Template Studio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Looksbay — Premier Squarespace Design, Custom Code & Template Studio",
    description:
      "Bespoke Squarespace 7.1 websites, custom code plugins, 90+ PageSpeed technical SEO, and conversion-ready templates.",
    images: ["/looksbay-logo.png"],
    creator: "@looksbay",
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  category: "technology",
};

const globalJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["Organization", "ProfessionalService"],
      "@id": "https://www.looksbay.com/#organization",
      name: "Looksbay Studio",
      alternateName: "Looksbay",
      url: "https://www.looksbay.com",
      logo: {
        "@type": "ImageObject",
        "@id": "https://www.looksbay.com/#logo",
        url: "https://www.looksbay.com/assets/favicon.png",
        caption: "Looksbay Studio Logo",
      },
      image: "https://www.looksbay.com/looksbay-logo.png",
      description:
        "Full-service web design and development agency founded by MD Mahidi Hasan, serving international clients across the USA, UK, Canada, and worldwide on Squarespace, WordPress, Shopify, Wix, Webflow, and custom web applications.",
      email: "helplooksbay@gmail.com",
      priceRange: "$$",
      founder: {
        "@id": "https://www.looksbay.com/#founder",
      },
      sameAs: [
        "https://www.facebook.com/share/1FtjoBsNXu/?mibextid=wwXIfr",
        "https://www.instagram.com/looksbay",
        "https://www.linkedin.com/company/looksbay",
      ],
      address: {
        "@type": "PostalAddress",
        addressCountry: "BD",
      },
      areaServed: [
        { "@type": "Country", name: "United States" },
        { "@type": "Country", name: "United Kingdom" },
        { "@type": "Country", name: "Canada" },
        { "@type": "Country", name: "Australia" },
        { "@type": "Country", name: "Mexico" },
        { "@type": "Place", name: "Worldwide" },
      ],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Squarespace Design and Development Services",
        itemListElement: [
          {
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: "Bespoke Squarespace Web Design",
              description:
                "Custom Squarespace 7.1 websites crafted from Figma wireframes to high-converting Fluid Engine launch.",
            },
          },
          {
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: "Custom Code & Plugin Development",
              description:
                "Advanced CSS architecture, custom JavaScript animations, API integrations, and bespoke plugins for Squarespace.",
            },
          },
          {
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: "Technical SEO & Speed Optimization",
              description:
                "Core Web Vitals tuning, structured schema markups, and guaranteed 90+ mobile PageSpeed scores.",
            },
          },
          {
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: "Platform Migrations to Squarespace",
              description:
                "Zero-downtime migrations from WordPress, Wix, Webflow, and Shopify with 100% SEO ranking preservation.",
            },
          },
          {
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: "Premium Squarespace 7.1 Templates",
              description:
                "Designer-grade, mobile-responsive Squarespace templates with instant transfer and optional 48-hour setup.",
            },
          },
        ],
      },
    },
    {
      "@type": "Person",
      "@id": "https://www.looksbay.com/#founder",
      name: "MD Mahidi Hasan",
      jobTitle: "Founder & Lead Web Developer",
      description:
        "Full-stack web developer and CMS specialist with 4+ years of hands-on experience delivering 700+ completed website projects with 100% client satisfaction for brands across the USA, UK, Canada, and worldwide.",
      image: "https://www.looksbay.com/images/founder-mahidi.jpg",
      url: "https://www.looksbay.com",
      worksFor: {
        "@id": "https://www.looksbay.com/#organization",
      },
      sameAs: [
        "https://www.facebook.com/share/1FtjoBsNXu/?mibextid=wwXIfr",
        "https://www.linkedin.com/company/looksbay",
      ],
      knowsAbout: [
        "Squarespace Development",
        "WordPress Development",
        "Shopify E-Commerce",
        "Wix Web Design",
        "Webflow Development",
        "Custom CSS & JavaScript",
        "Technical SEO",
        "Core Web Vitals Optimization",
      ],
    },
    {
      "@type": "WebSite",
      "@id": "https://www.looksbay.com/#website",
      url: "https://www.looksbay.com",
      name: "Looksbay",
      description: "Web Design Agency & Custom Development Studio — USA, UK, Canada & Worldwide",
      publisher: {
        "@id": "https://www.looksbay.com/#organization",
      },
      inLanguage: "en-US",
    },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="scroll-smooth scroll-pt-[94px] motion-reduce:scroll-auto">
      <head>
        <link rel="preconnect" href="https://images.squarespace-cdn.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.squarespace-cdn.com" />
        <link rel="preconnect" href="https://images.unsplash.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(globalJsonLd) }}
        />
      </head>
      <body className="font-sans antialiased bg-paper text-ink selection:bg-[#cce4ff] selection:text-[#1d1d1f]">
        <AppProviders>
          <SiteShell>{children}</SiteShell>
        </AppProviders>
      </body>
    </html>
  );
}