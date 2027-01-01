import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "./client.js";
import type { DeliveryType, Platform } from "./generated/prisma/enums.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function hashBetterAuthPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const key = crypto.scryptSync(password.normalize("NFKC"), salt, 64, {
    N: 16384,
    r: 16,
    p: 1,
    maxmem: 128 * 16384 * 16 * 2,
  });
  return `${salt}:${key.toString("hex")}`;
}

/**
 * Create a minimal valid ZIP buffer containing README.txt for seeded DOWNLOAD templates.
 */
function createMinimalZipBuffer(fileName: string, contentText: string): Buffer {
  const nameBuf = Buffer.from(fileName, "utf8");
  const dataBuf = Buffer.from(contentText, "utf8");
  const crc = crc32(dataBuf);

  const localHeader = Buffer.alloc(30 + nameBuf.length);
  localHeader.writeUInt32LE(0x04034b50, 0);
  localHeader.writeUInt16LE(20, 4);
  localHeader.writeUInt16LE(0, 6);
  localHeader.writeUInt16LE(0, 8);
  localHeader.writeUInt16LE(0, 10);
  localHeader.writeUInt16LE(0, 12);
  localHeader.writeUInt32LE(crc >>> 0, 14);
  localHeader.writeUInt32LE(dataBuf.length, 18);
  localHeader.writeUInt32LE(dataBuf.length, 22);
  localHeader.writeUInt16LE(nameBuf.length, 26);
  localHeader.writeUInt16LE(0, 28);
  nameBuf.copy(localHeader, 30);

  const centralHeader = Buffer.alloc(46 + nameBuf.length);
  centralHeader.writeUInt32LE(0x02014b50, 0);
  centralHeader.writeUInt16LE(20, 4);
  centralHeader.writeUInt16LE(20, 6);
  centralHeader.writeUInt16LE(0, 8);
  centralHeader.writeUInt16LE(0, 10);
  centralHeader.writeUInt16LE(0, 12);
  centralHeader.writeUInt16LE(0, 14);
  centralHeader.writeUInt32LE(crc >>> 0, 16);
  centralHeader.writeUInt32LE(dataBuf.length, 20);
  centralHeader.writeUInt32LE(dataBuf.length, 24);
  centralHeader.writeUInt16LE(nameBuf.length, 28);
  centralHeader.writeUInt16LE(0, 30);
  centralHeader.writeUInt16LE(0, 32);
  centralHeader.writeUInt16LE(0, 34);
  centralHeader.writeUInt16LE(0, 36);
  centralHeader.writeUInt32LE(0, 38);
  centralHeader.writeUInt32LE(0, 42);
  nameBuf.copy(centralHeader, 46);

  const centralDirOffset = localHeader.length + dataBuf.length;
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(centralHeader.length, 12);
  eocd.writeUInt32LE(centralDirOffset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([localHeader, dataBuf, centralHeader, eocd]);
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buf) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

async function main() {
  // 1. Default Platform Settings
  await prisma.setting.upsert({
    where: { key: "platform" },
    update: {},
    create: {
      key: "platform",
      value: {
        commissionBps: 2000,
        holdDays: 14,
        minPayoutCents: 5000,
      },
    },
  });

  // 2. Categories
  const categorySeeds = [
    { name: "Designer & Portfolio", slug: "designer", sortOrder: 1 },
    { name: "Startup & SaaS", slug: "startup", sortOrder: 2 },
    { name: "Sales Pages", slug: "sales-pages", sortOrder: 3 },
    { name: "Wellness & Coaching", slug: "wellness", sortOrder: 4 },
    { name: "Real Estate", slug: "real-estate", sortOrder: 5 },
    { name: "Law & Consultancy", slug: "consultancy", sortOrder: 6 },
    { name: "Social & Creators", slug: "social-media", sortOrder: 7 },
    { name: "Next.js & Code", slug: "nextjs-code", sortOrder: 8 },
    { name: "WordPress Themes", slug: "wordpress", sortOrder: 9 },
    { name: "Non-profit", slug: "non-profit", sortOrder: 10 },
  ];

  const categoriesBySlug = new Map<string, string>();
  for (const cat of categorySeeds) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, sortOrder: cat.sortOrder },
      create: cat,
    });
    categoriesBySlug.set(cat.slug, record.id);
  }

  // 3. Users (Admin, Official Looksbay Seller, Demo Buyer)
  const users = [
    {
      id: "user_admin_looksbay",
      name: "MD Mahidi Hasan",
      email: "admin@looksbay.com",
      role: "ADMIN" as const,
      password: "AdminPassword123!",
    },
    {
      id: "user_seller_looksbay",
      name: "Looksbay Studio",
      email: "studio@looksbay.com",
      role: "SELLER" as const,
      password: "SellerPassword123!",
    },
    {
      id: "user_buyer_demo",
      name: "Alex Morgan",
      email: "buyer@looksbay.com",
      role: "USER" as const,
      password: "BuyerPassword123!",
    },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, emailVerified: true },
      create: {
        id: u.id,
        name: u.name,
        email: u.email,
        emailVerified: true,
        role: u.role,
      },
    });

    const existingAccount = await prisma.account.findFirst({
      where: { userId: u.id, providerId: "credential" },
    });

    if (!existingAccount) {
      await prisma.account.create({
        data: {
          id: `acc_${u.id}`,
          userId: u.id,
          accountId: u.id,
          providerId: "credential",
          password: hashBetterAuthPassword(u.password),
        },
      });
    }
  }

  // 4. Seller Profile
  const seller = await prisma.sellerProfile.upsert({
    where: { userId: "user_seller_looksbay" },
    update: { status: "APPROVED" },
    create: {
      id: "seller_looksbay_studio",
      userId: "user_seller_looksbay",
      handle: "looksbay-studio",
      displayName: "Looksbay Studio",
      bio: "Squarespace Circle Platinum Partner studio crafting conversion-ready templates, custom code kits, and flagship web experiences.",
      website: "https://www.looksbay.com",
      portfolioUrl: "https://www.looksbay.com/portfolio",
      status: "APPROVED",
    },
  });

  // Ensure downloadable ZIP files exist for local storage testing
  const storagePrivateDir = path.resolve(
    __dirname,
    "../../../apps/server/storage/private/templates/bundles",
    seller.id
  );
  fs.mkdirSync(storagePrivateDir, { recursive: true });

  const nextZipRelKey = `templates/bundles/${seller.id}/apex-nextjs-saas-1.0.0.zip`;
  const wpZipRelKey = `templates/bundles/${seller.id}/studio-press-wp-1.0.0.zip`;

  const nextZipBuf = createMinimalZipBuffer(
    "README.txt",
    "Apex Next.js 16 SaaS Starter Kit v1.0.0\nIncludes App Router, Tailwind CSS 4, and clean component architecture.\n"
  );
  const wpZipBuf = createMinimalZipBuffer(
    "README.txt",
    "Studio Press WordPress Block Theme v1.0.0\nUpload via Appearance -> Themes -> Add New.\n"
  );

  fs.writeFileSync(
    path.join(storagePrivateDir, "apex-nextjs-saas-1.0.0.zip"),
    nextZipBuf
  );
  fs.writeFileSync(
    path.join(storagePrivateDir, "studio-press-wp-1.0.0.zip"),
    wpZipBuf
  );

  // 5. Templates (migrating existing Squarespace collection + DOWNLOAD code/theme templates)
  interface SeedTemplate {
    slug: string;
    title: string;
    categorySlug: string;
    summary: string;
    description: string;
    platform: Platform;
    deliveryType: DeliveryType;
    priceCents: number;
    compareAtCents: number | null;
    demoUrl: string;
    imageUrl: string;
    tags: string[];
    features: string[];
    isFeatured: boolean;
    fileKey?: string;
    fileSize?: number;
  }

  const templates: SeedTemplate[] = [
    {
      slug: "robins",
      title: "Robins",
      categorySlug: "designer",
      summary:
        "Ultra-chic editorial website template for high-end designers and visual artists.",
      description:
        "Robins is designed for creatives who command premium rates. Built on Squarespace 7.1 Fluid Engine with graceful typography, asymmetrical grids, and seamless mobile responsiveness.",
      platform: "SQUARESPACE",
      deliveryType: "TRANSFER",
      priceCents: 18000,
      compareAtCents: 22500,
      demoUrl: "https://robins-template.squarespace.com",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/928774f4-b66c-4833-9a06-5c2bcc2726a6/vivienne-squarespace-template-cover.jpg?format=1000w",
      tags: ["Squarespace 7.1", "Editorial", "Designer", "Photography"],
      features: [
        "Squarespace 7.1 Fluid Engine drag-and-drop",
        "Pre-injected custom CSS micro-animations",
        "100% mobile optimized across iOS and Android",
        "6-month extended Squarespace trial + 20% off annual plan",
      ],
      isFeatured: true,
    },
    {
      slug: "perfectionist",
      title: "Perfectionist",
      categorySlug: "designer",
      summary:
        "Minimalist luxury aesthetic for modern coaches, creatives, and visual studios.",
      description:
        "Perfectionist delivers clean lines, generous breathing room, and structured conversion flows. Ideal for consultants, photographers, and studios looking to highlight their craft.",
      platform: "SQUARESPACE",
      deliveryType: "TRANSFER",
      priceCents: 18000,
      compareAtCents: 22500,
      demoUrl: "https://perfectionist-template.squarespace.com",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/efd626fb-6145-4420-915b-81b7633b5070/perfectionist-squarespace-template.png?format=1000w",
      tags: ["Squarespace 7.1", "Minimal", "Coaching", "Studio"],
      features: [
        "Fluid Engine 7.1 architecture",
        "Pre-integrated Acuity & Calendly booking sections",
        "Structured heading hierarchy & schema ready",
        "Step-by-step video walkthrough academy",
      ],
      isFeatured: true,
    },
    {
      slug: "launchday",
      title: "Launchday",
      categorySlug: "sales-pages",
      summary:
        "High-impact sales page and course launch template built for creators and startups.",
      description:
        "Engineered specifically to convert cold traffic into buyers. Includes dedicated long-form sales pages, video testimonials, tiered pricing tables, and FAQ accordions.",
      platform: "SQUARESPACE",
      deliveryType: "TRANSFER",
      priceCents: 18000,
      compareAtCents: 22500,
      demoUrl: "https://launchday-template.squarespace.com",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/fd0aff35-a3ae-40de-9979-d61848e5b68f/launchday-squarespace-template.png?format=1000w",
      tags: ["Sales Page", "Course Creator", "Startup", "Conversion"],
      features: [
        "Long-form high-converting sales page layout",
        "Curriculum & module breakdown blocks",
        "Pricing tiers and testimonial wall of love",
        "Instant collaborator site transfer",
      ],
      isFeatured: true,
    },
    {
      slug: "stories",
      title: "Stories",
      categorySlug: "designer",
      summary:
        "Editorial storytelling experience for modern wedding planners and interior designers.",
      description:
        "A soulful, magazine-style layout celebrating visual narratives, intimate photography, and client testimonials.",
      platform: "SQUARESPACE",
      deliveryType: "TRANSFER",
      priceCents: 18000,
      compareAtCents: 22500,
      demoUrl: "https://stories-template.squarespace.com",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/20b9bad3-232d-4276-9946-2d208e02c3e0/stories-squarespace-template.png?format=1000w",
      tags: ["Wedding", "Interior Design", "Editorial", "Blogging"],
      features: [
        "Magazine-cover hero and serif typography pairings",
        "Gallery showcase with responsive mobile reflow",
        "Editorial journal and single article templates",
      ],
      isFeatured: false,
    },
    {
      slug: "good-vibes",
      title: "Good Vibes",
      categorySlug: "wellness",
      summary:
        "Vibrant and welcoming template for wellness clinics, therapists, and holistic coaches.",
      description:
        "Warm, calming color palette, soothing layouts, and effortless navigation designed to put clients immediately at ease.",
      platform: "SQUARESPACE",
      deliveryType: "TRANSFER",
      priceCents: 18000,
      compareAtCents: 22500,
      demoUrl: "https://goodvibes-template.squarespace.com",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/c856ab54-ce43-402d-ba25-383e0d7e685a/good-vibes-squarespace-template.png?format=1000w",
      tags: ["Wellness", "Therapist", "Coaching"],
      features: [
        "Acuity scheduling booking section",
        "Practice credentials & modalities layout",
        "FAQ & privacy notice templates",
      ],
      isFeatured: false,
    },
    {
      slug: "social-motion",
      title: "Social Motion",
      categorySlug: "social-media",
      summary:
        "Dynamic, video-friendly template for social media agencies and content creators.",
      description:
        "Bold headings, interactive reel embeds, testimonial sliders, and transparent package pricing tables.",
      platform: "SQUARESPACE",
      deliveryType: "TRANSFER",
      priceCents: 18000,
      compareAtCents: 22500,
      demoUrl: "https://socialmotion-template.squarespace.com",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/744cada9-9614-4053-b913-94168433649a/social-motion-squarespace-template-cover.jpg?format=1000w",
      tags: ["Social Media", "Creators", "Agency", "Video"],
      features: [
        "Responsive video reel embeds",
        "ROI metrics & case study badges",
        "Service retainer & preset shop pages",
      ],
      isFeatured: false,
    },
    {
      slug: "vanguard",
      title: "Vanguard",
      categorySlug: "consultancy",
      summary:
        "Corporate prestige and authoritative trust for legal firms, finance, and advisory practices.",
      description:
        "Deep navy tones, structured practice area grids, attorney bio cards, and quick consultation request flows.",
      platform: "SQUARESPACE",
      deliveryType: "TRANSFER",
      priceCents: 18000,
      compareAtCents: 22500,
      demoUrl: "https://vanguard-template.squarespace.com",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/efd626fb-6145-4420-915b-81b7633b5070/perfectionist-squarespace-template.png?format=1000w",
      tags: ["Lawyer", "Finance", "Consultancy"],
      features: [
        "Practice area showcase & partner bio cards",
        "Case results & insights feed",
        "CRM-ready consultation request form",
      ],
      isFeatured: false,
    },
    {
      slug: "haven",
      title: "Haven",
      categorySlug: "real-estate",
      summary:
        "Warm, architectural elegance for real estate developers and luxury property consultants.",
      description:
        "Showcase luxury listings, neighbourhood guides, and client success stories with high-resolution gallery sliders.",
      platform: "SQUARESPACE",
      deliveryType: "TRANSFER",
      priceCents: 18000,
      compareAtCents: 22500,
      demoUrl: "https://haven-template.squarespace.com",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/20b9bad3-232d-4276-9946-2d208e02c3e0/stories-squarespace-template.png?format=1000w",
      tags: ["Real Estate", "Property", "Architecture"],
      features: [
        "Featured listings grid & property detail pages",
        "Neighbourhood guides & valuation lead capture",
        "Mobile-first photo galleries",
      ],
      isFeatured: false,
    },
    {
      slug: "common-ground",
      title: "Common Ground",
      categorySlug: "non-profit",
      summary:
        "Purpose-driven design for non-profits, foundations, and community impact organizations.",
      description:
        "Highlight missions, donation drives, volunteer onboarding, and annual impact reports with inspiring visual clarity.",
      platform: "SQUARESPACE",
      deliveryType: "TRANSFER",
      priceCents: 18000,
      compareAtCents: 22500,
      demoUrl: "https://commonground-template.squarespace.com",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/c856ab54-ce43-402d-ba25-383e0d7e685a/good-vibes-squarespace-template.png?format=1000w",
      tags: ["Non-profit", "Community", "Donations"],
      features: [
        "Donation & sponsorship call-to-action sections",
        "Annual impact metrics showcase",
        "Volunteer signup and newsletter flows",
      ],
      isFeatured: false,
    },
    {
      slug: "apex-nextjs-saas",
      title: "Apex SaaS Kit",
      categorySlug: "nextjs-code",
      summary:
        "Production-ready Next.js 16 + Tailwind CSS 4 SaaS landing page and dashboard kit.",
      description:
        "Ship your SaaS marketing site and customer dashboard in hours. Built with TypeScript strict mode, React 19 Server Components, accessible UI primitives, and 99+ Lighthouse performance.",
      platform: "NEXTJS",
      deliveryType: "DOWNLOAD",
      priceCents: 14900,
      compareAtCents: 19900,
      demoUrl: "https://www.looksbay.com/portfolio",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/fd0aff35-a3ae-40de-9979-d61848e5b68f/launchday-squarespace-template.png?format=1000w",
      tags: ["Next.js 16", "React 19", "Tailwind 4", "TypeScript"],
      features: [
        "Next.js 16 App Router + TypeScript strict",
        "Tailwind CSS 4 tokens + accessible components",
        "Instant ZIP download with full source code",
      ],
      isFeatured: true,
      fileKey: nextZipRelKey,
      fileSize: nextZipBuf.length,
    },
    {
      slug: "studio-press-wp",
      title: "Studio Press Theme",
      categorySlug: "wordpress",
      summary:
        "Clean Gutenberg block theme for WordPress agencies, writers, and independent studios.",
      description:
        "A lightweight, Core Web Vitals-tuned WordPress Full Site Editing theme packaged as a ready-to-install ZIP bundle.",
      platform: "WORDPRESS",
      deliveryType: "DOWNLOAD",
      priceCents: 9900,
      compareAtCents: 12900,
      demoUrl: "https://www.looksbay.com/portfolio",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/928774f4-b66c-4833-9a06-5c2bcc2726a6/vivienne-squarespace-template-cover.jpg?format=1000w",
      tags: ["WordPress", "Block Theme", "SEO", "Fast"],
      features: [
        "Zero page-builder bloat (native Gutenberg FSE)",
        "Schema markup and clean semantic HTML",
        "Instant ZIP theme package download",
      ],
      isFeatured: false,
      fileKey: wpZipRelKey,
      fileSize: wpZipBuf.length,
    },
  ];

  const createdTemplates = new Map<string, { id: string; priceCents: number }>();
  for (const t of templates) {
    const categoryId = categoriesBySlug.get(t.categorySlug)!;
    const record = await prisma.template.upsert({
      where: { slug: t.slug },
      update: {
        title: t.title,
        summary: t.summary,
        description: t.description,
        platform: t.platform,
        deliveryType: t.deliveryType,
        priceCents: t.priceCents,
        compareAtCents: t.compareAtCents,
        demoUrl: t.demoUrl,
        tags: t.tags,
        features: t.features,
        isFeatured: t.isFeatured,
        status: "PUBLISHED",
      },
      create: {
        sellerId: seller.id,
        categoryId,
        title: t.title,
        slug: t.slug,
        summary: t.summary,
        description: t.description,
        platform: t.platform,
        deliveryType: t.deliveryType,
        priceCents: t.priceCents,
        compareAtCents: t.compareAtCents,
        demoUrl: t.demoUrl,
        tags: t.tags,
        features: t.features,
        status: "PUBLISHED",
        publishedAt: new Date(),
        isFeatured: t.isFeatured,
        viewCount: 120,
      },
    });
    createdTemplates.set(t.slug, { id: record.id, priceCents: record.priceCents });

    const mediaCount = await prisma.templateMedia.count({
      where: { templateId: record.id },
    });
    if (mediaCount === 0) {
      await prisma.templateMedia.create({
        data: {
          templateId: record.id,
          key: t.imageUrl,
          alt: `${t.title} preview`,
          sortOrder: 0,
        },
      });
    }

    await prisma.templateVersion.upsert({
      where: { templateId_version: { templateId: record.id, version: "1.0.0" } },
      update: {
        fileKey: t.fileKey ?? null,
        fileSize: t.fileSize ?? null,
        status: "PUBLISHED",
      },
      create: {
        templateId: record.id,
        version: "1.0.0",
        fileKey: t.fileKey ?? null,
        fileSize: t.fileSize ?? null,
        changelog: "Initial marketplace release",
        status: "PUBLISHED",
      },
    });
  }

  // 6. Demo Coupon
  await prisma.coupon.upsert({
    where: { code: "WELCOME20" },
    update: {},
    create: {
      sellerId: seller.id,
      code: "WELCOME20",
      type: "PERCENT",
      value: 20,
      maxUses: 500,
      active: true,
    },
  });

  // 7. Seed one completed sample order + license + review + ledger credit if none exist yet
  const existingOrders = await prisma.order.count();
  const apex = createdTemplates.get("apex-nextjs-saas");
  if (existingOrders === 0 && apex) {
    const paidAt = new Date(Date.now() - 16 * 24 * 60 * 60 * 1000); // 16 days ago (already released!)
    const availableAt = new Date(paidAt.getTime() + 14 * 24 * 60 * 60 * 1000);
    const commissionCents = Math.round((apex.priceCents * 2000) / 10000);
    const sellerNetCents = apex.priceCents - commissionCents;

    const order = await prisma.order.create({
      data: {
        number: "LB-20261215-SEED01",
        buyerId: "user_buyer_demo",
        templateId: apex.id,
        status: "PAID",
        priceCents: apex.priceCents,
        discountCents: 0,
        totalCents: apex.priceCents,
        commissionRateBps: 2000,
        commissionCents,
        sellerNetCents,
        currency: "USD",
        provider: "mock",
        providerRef: "mock_sess_seed_01",
        paidAt,
      },
    });

    await prisma.license.create({
      data: {
        key: "LB-SEED-DEMO-2027-0001",
        orderId: order.id,
        userId: "user_buyer_demo",
        templateId: apex.id,
      },
    });

    await prisma.ledgerEntry.create({
      data: {
        sellerId: seller.id,
        type: "SALE_CREDIT",
        amountCents: sellerNetCents,
        availableAt,
        orderId: order.id,
      },
    });

    await prisma.review.create({
      data: {
        templateId: apex.id,
        userId: "user_buyer_demo",
        rating: 5,
        comment:
          "Clean TypeScript architecture and super easy to customize. Saved our launch two weeks of setup.",
      },
    });

    await prisma.template.update({
      where: { id: apex.id },
      data: { salesCount: 1, ratingAvg: 5, ratingCount: 1 },
    });
  }

  console.log("Seed completed successfully:");
  console.log("  Admin:  admin@looksbay.com / AdminPassword123!");
  console.log("  Seller: studio@looksbay.com / SellerPassword123!");
  console.log("  Buyer:  buyer@looksbay.com / BuyerPassword123!");
  console.log("  Coupon: WELCOME20 (20% off)");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
