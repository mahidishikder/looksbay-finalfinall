import { prisma } from "./client.js";
import type {
  DeliveryType,
  FulfillmentStatus,
  Platform,
  TemplateStatus,
} from "./generated/prisma/enums.js";
import {
  ensurePlatformSettingsAndCategories,
  upsertSeedUsers,
  writeSeedBundleZip,
  type SeedUserSpec,
} from "./seed-helpers.js";

function daysAgo(days: number, hourUtc = 14): Date {
  const d = new Date();
  d.setUTCHours(hourUtc, 30, 0, 0);
  d.setUTCDate(d.getUTCDate() - days);
  return d;
}

async function main() {
  console.log("Seeding Looksbay comprehensive dummy dataset...");

  const categoriesBySlug = await ensurePlatformSettingsAndCategories();

  // 1. Dummy Admins, Sellers (Active + Applicants), and Buyers
  const dummyUsers: SeedUserSpec[] = [
    // Admins
    {
      id: "user_admin_looksbay",
      name: "MD Mahidi Hasan",
      email: "admin@looksbay.com",
      role: "ADMIN",
      password: "AdminPassword123!",
    },
    {
      id: "user_admin_ops_dummy",
      name: "Sara Chen",
      email: "ops@looksbay.com",
      role: "ADMIN",
      password: "AdminPassword123!",
    },
    // Approved Sellers
    {
      id: "user_seller_looksbay",
      name: "Looksbay Studio",
      email: "studio@looksbay.com",
      role: "SELLER",
      password: "SellerPassword123!",
    },
    {
      id: "user_seller_nova_dummy",
      name: "Tariq Rahman",
      email: "nova@looksbay.com",
      role: "SELLER",
      password: "SellerPassword123!",
    },
    {
      id: "user_seller_kinetik_dummy",
      name: "Hana Kobayashi",
      email: "kinetik@looksbay.com",
      role: "SELLER",
      password: "SellerPassword123!",
    },
    // Pending & Rejected Seller Applicants (stay USER until admin approves)
    {
      id: "user_seller_pending_dummy",
      name: "Omar Faruk",
      email: "applicant@looksbay.com",
      role: "USER",
      password: "SellerPassword123!",
    },
    {
      id: "user_seller_rejected_dummy",
      name: "Lucas Meyer",
      email: "rejected-seller@looksbay.com",
      role: "USER",
      password: "SellerPassword123!",
    },
    // Buyers
    {
      id: "user_buyer_demo",
      name: "Alex Morgan",
      email: "buyer@looksbay.com",
      role: "USER",
      password: "BuyerPassword123!",
    },
    {
      id: "user_buyer_elena_dummy",
      name: "Elena Rostova",
      email: "elena@looksbay.com",
      role: "USER",
      password: "BuyerPassword123!",
    },
    {
      id: "user_buyer_marcus_dummy",
      name: "Marcus Vance",
      email: "marcus@looksbay.com",
      role: "USER",
      password: "BuyerPassword123!",
    },
    {
      id: "user_buyer_priya_dummy",
      name: "Priya Nair",
      email: "priya@looksbay.com",
      role: "USER",
      password: "BuyerPassword123!",
    },
  ];

  await upsertSeedUsers(dummyUsers);

  const userRows = await prisma.user.findMany({
    where: { email: { in: dummyUsers.map((u) => u.email) } },
    select: { id: true, email: true },
  });
  const userIdByEmail = new Map(userRows.map((u) => [u.email, u.id]));

  // 2. Seller Profiles across statuses (APPROVED, PENDING, REJECTED)
  const sellerConfigs = [
    {
      id: "seller_looksbay_studio",
      userId: userIdByEmail.get("studio@looksbay.com")!,
      handle: "looksbay-studio",
      displayName: "Looksbay Studio",
      bio: "Squarespace Circle Platinum Partner crafting high-converting web templates & SaaS UI kits.",
      website: "https://www.looksbay.com",
      portfolioUrl: "https://www.looksbay.com/portfolio",
      status: "APPROVED" as const,
      rejectionReason: null,
    },
    {
      id: "seller_dummy_nova",
      userId: userIdByEmail.get("nova@looksbay.com")!,
      handle: "studio-nova",
      displayName: "Studio Nova",
      bio: "Full-stack product design studio building Next.js 16 starter kits and Webflow systems.",
      website: "https://studionova.example.com",
      portfolioUrl: "https://studionova.example.com/work",
      status: "APPROVED" as const,
      rejectionReason: null,
    },
    {
      id: "seller_dummy_kinetik",
      userId: userIdByEmail.get("kinetik@looksbay.com")!,
      handle: "kinetik-labs",
      displayName: "Kinetik Labs",
      bio: "Boutique ecommerce and headless storefront engineers specializing in Shopify & Framer.",
      website: "https://kinetiklabs.example.com",
      portfolioUrl: "https://kinetiklabs.example.com/showcase",
      status: "APPROVED" as const,
      rejectionReason: null,
    },
    {
      id: "seller_dummy_pending",
      userId: userIdByEmail.get("applicant@looksbay.com")!,
      handle: "pixel-craft",
      displayName: "Pixel Craft Co",
      bio: "Independent Squarespace & Wix designer applying to publish minimalist agency templates.",
      website: "https://pixelcraft.example.com",
      portfolioUrl: "https://pixelcraft.example.com/portfolio",
      status: "PENDING" as const,
      rejectionReason: null,
    },
    {
      id: "seller_dummy_rejected",
      userId: userIdByEmail.get("rejected-seller@looksbay.com")!,
      handle: "draft-works",
      displayName: "DraftWorks Studio",
      bio: "Experimental landing page kit creator.",
      website: "https://draftworks.example.com",
      portfolioUrl: "https://draftworks.example.com/work",
      status: "REJECTED" as const,
      rejectionReason:
        "Please include live responsive demo links for at least two completed projects before reapplying.",
    },
  ];

  const sellerIdByHandle = new Map<string, string>();
  for (const sc of sellerConfigs) {
    const existingHandle = await prisma.sellerProfile.findUnique({
      where: { handle: sc.handle },
      select: { id: true, userId: true },
    });
    const record = existingHandle
      ? existingHandle
      : await prisma.sellerProfile.upsert({
          where: { userId: sc.userId },
          update: {
            displayName: sc.displayName,
            bio: sc.bio,
            website: sc.website,
            portfolioUrl: sc.portfolioUrl,
            status: sc.status,
            rejectionReason: sc.rejectionReason,
          },
          create: sc,
        });
    sellerIdByHandle.set(sc.handle, record.id);
  }

  const looksbaySellerId = sellerIdByHandle.get("looksbay-studio")!;
  const novaSellerId = sellerIdByHandle.get("studio-nova")!;
  const kinetikSellerId = sellerIdByHandle.get("kinetik-labs")!;

  // 3. Create real downloadable ZIP bundles for DOWNLOAD templates
  const apexBundle = writeSeedBundleZip(
    looksbaySellerId,
    "apex-nextjs-saas-1.0.0.zip",
    "Apex Next.js 16 SaaS Starter Kit v1.0.0\nApp Router + Tailwind CSS 4 + Strict TypeScript.\n"
  );
  const novaSaasBundle = writeSeedBundleZip(
    novaSellerId,
    "novasaas-boilerplate-2.1.0.zip",
    "NovaSaaS Boilerplate Pro v2.1.0\nIncludes billing views, auth pages, and reusable chart widgets.\n"
  );
  const monoDocsBundle = writeSeedBundleZip(
    novaSellerId,
    "monodocs-developer-1.2.0.zip",
    "MonoDocs Developer Documentation Kit v1.2.0\nMDX docs, search bar, and dark syntax highlighting.\n"
  );
  const lumiereBundle = writeSeedBundleZip(
    kinetikSellerId,
    "lumiere-editorial-wp-1.0.0.zip",
    "Lumiere Editorial WordPress Block Theme v1.0.0\nFull-site editing theme with clean schema.\n"
  );
  const prismPendingBundle = writeSeedBundleZip(
    novaSellerId,
    "prism-ai-landing-1.0.0.zip",
    "Prism AI Landing Kit v1.0.0\nPending moderation review bundle.\n"
  );

  // 4. Templates across PUBLISHED, PENDING_REVIEW, DRAFT, and REJECTED states
  interface DummyTemplateSpec {
    sellerId: string;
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
    status: TemplateStatus;
    rejectionReason?: string;
    isFeatured: boolean;
    viewCount: number;
    fileKey?: string;
    fileSize?: number;
  }

  const templateSpecs: DummyTemplateSpec[] = [
    {
      sellerId: looksbaySellerId,
      slug: "apex-nextjs-saas",
      title: "Apex SaaS Kit",
      categorySlug: "nextjs-code",
      summary:
        "Production-ready Next.js 16 + Tailwind CSS 4 SaaS landing page and dashboard kit.",
      description:
        "Ship your SaaS marketing site and customer dashboard in hours with strict TypeScript and accessible primitives.",
      platform: "NEXTJS",
      deliveryType: "DOWNLOAD",
      priceCents: 14900,
      compareAtCents: 19900,
      demoUrl: "https://www.looksbay.com/portfolio",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/fd0aff35-a3ae-40de-9979-d61848e5b68f/launchday-squarespace-template.png?format=1000w",
      tags: ["Next.js 16", "React 19", "Tailwind 4"],
      features: [
        "Next.js 16 App Router + TypeScript strict",
        "Tailwind CSS 4 tokens",
        "Instant ZIP download",
      ],
      status: "PUBLISHED",
      isFeatured: true,
      viewCount: 1420,
      fileKey: apexBundle.fileKey,
      fileSize: apexBundle.fileSize,
    },
    {
      sellerId: novaSellerId,
      slug: "novasaas-boilerplate-pro",
      title: "NovaSaaS Boilerplate Pro",
      categorySlug: "startup",
      summary:
        "Multi-tenant SaaS starter with pricing tables, billing UI, and dark analytics dashboard.",
      description:
        "Crafted for indie founders launching B2B SaaS faster. Ships with modular dashboard charts, onboarding screens, and clean Tailwind 4 styling.",
      platform: "NEXTJS",
      deliveryType: "DOWNLOAD",
      priceCents: 12900,
      compareAtCents: 17900,
      demoUrl: "https://studionova.example.com/novasaas",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/fd0aff35-a3ae-40de-9979-d61848e5b68f/launchday-squarespace-template.png?format=1000w",
      tags: ["SaaS", "Next.js", "Dark Mode", "Dashboard"],
      features: [
        "Full dark/light analytics dashboard pages",
        "Responsive pricing and checkout layouts",
        "Clean Zod validation examples",
      ],
      status: "PUBLISHED",
      isFeatured: true,
      viewCount: 980,
      fileKey: novaSaasBundle.fileKey,
      fileSize: novaSaasBundle.fileSize,
    },
    {
      sellerId: novaSellerId,
      slug: "framefolio-agency-kit",
      title: "Framefolio Agency Kit",
      categorySlug: "designer",
      summary:
        "Interactive Webflow studio template with case-study CMS, kinetic grid, and booking flow.",
      description:
        "Built for boutique design studios and creative directors seeking crisp typography and conversion-ready case study pages.",
      platform: "WEBFLOW",
      deliveryType: "TRANSFER",
      priceCents: 16900,
      compareAtCents: 21000,
      demoUrl: "https://studionova.example.com/framefolio",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/928774f4-b66c-4833-9a06-5c2bcc2726a6/vivienne-squarespace-template-cover.jpg?format=1000w",
      tags: ["Webflow", "Agency", "Portfolio", "CMS"],
      features: [
        "Direct Webflow project clone transfer",
        "CMS-driven portfolio case studies",
        "Retainer calculator & inquiry form",
      ],
      status: "PUBLISHED",
      isFeatured: true,
      viewCount: 740,
    },
    {
      sellerId: kinetikSellerId,
      slug: "shopcraft-headless-store",
      title: "ShopCraft Shopify OS 2.0",
      categorySlug: "sales-pages",
      summary:
        "High-velocity Shopify 2.0 theme designed for modern D2C skincare and apparel brands.",
      description:
        "Optimized product detail drawers, sticky cart upsells, and editorial lookbook sections engineered for mobile conversion.",
      platform: "SHOPIFY",
      deliveryType: "TRANSFER",
      priceCents: 19900,
      compareAtCents: 24900,
      demoUrl: "https://kinetiklabs.example.com/shopcraft",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/efd626fb-6145-4420-915b-81b7633b5070/perfectionist-squarespace-template.png?format=1000w",
      tags: ["Shopify", "Ecommerce", "D2C", "Mobile First"],
      features: [
        "Shopify Online Store 2.0 sections everywhere",
        "Slide-out cart drawer with free-shipping meter",
        "Guided store collaborator transfer",
      ],
      status: "PUBLISHED",
      isFeatured: false,
      viewCount: 620,
    },
    {
      sellerId: novaSellerId,
      slug: "monodocs-developer-kit",
      title: "MonoDocs Developer Docs",
      categorySlug: "nextjs-code",
      summary:
        "Minimalist technical documentation and changelog template powered by Next.js App Router.",
      description:
        "Zero-bloat developer portal with left sidebar navigation, search shortcut modal, API reference blocks, and dark mode.",
      platform: "NEXTJS",
      deliveryType: "DOWNLOAD",
      priceCents: 7900,
      compareAtCents: 9900,
      demoUrl: "https://studionova.example.com/monodocs",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/20b9bad3-232d-4276-9946-2d208e02c3e0/stories-squarespace-template.png?format=1000w",
      tags: ["Documentation", "Next.js", "API", "Dark UI"],
      features: [
        "Command palette search & table of contents",
        "Code block copy & multi-tab snippets",
        "Instant ZIP package download",
      ],
      status: "PUBLISHED",
      isFeatured: false,
      viewCount: 410,
      fileKey: monoDocsBundle.fileKey,
      fileSize: monoDocsBundle.fileSize,
    },
    {
      sellerId: kinetikSellerId,
      slug: "lumiere-editorial-wp",
      title: "Lumiere Editorial WordPress",
      categorySlug: "wordpress",
      summary:
        "Fast, accessible Gutenberg block theme built for digital magazines and consultants.",
      description:
        "Achieves 98+ Core Web Vitals out of the box using native WordPress block patterns and minimal CSS.",
      platform: "WORDPRESS",
      deliveryType: "DOWNLOAD",
      priceCents: 8900,
      compareAtCents: null,
      demoUrl: "https://kinetiklabs.example.com/lumiere",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/c856ab54-ce43-402d-ba25-383e0d7e685a/good-vibes-squarespace-template.png?format=1000w",
      tags: ["WordPress", "Gutenberg", "Magazine"],
      features: [
        "Native Full Site Editing block patterns",
        "Clean semantic markup for technical SEO",
        "Installable WordPress theme ZIP",
      ],
      status: "PUBLISHED",
      isFeatured: false,
      viewCount: 330,
      fileKey: lumiereBundle.fileKey,
      fileSize: lumiereBundle.fileSize,
    },
    // Pending Admin Moderation Queue
    {
      sellerId: novaSellerId,
      slug: "prism-ai-landing-pending",
      title: "Prism AI Landing Kit",
      categorySlug: "startup",
      summary:
        "Bento dark-mode landing template built for AI startups and API developer tools.",
      description:
        "Includes interactive prompt playground teaser, benchmark cards, and pricing comparison matrix ready for Next.js 16.",
      platform: "NEXTJS",
      deliveryType: "DOWNLOAD",
      priceCents: 11900,
      compareAtCents: null,
      demoUrl: "https://studionova.example.com/prism",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/744cada9-9614-4053-b913-94168433649a/social-motion-squarespace-template-cover.jpg?format=1000w",
      tags: ["AI", "Startup", "Next.js"],
      features: ["Bento showcase grid", "Pricing matrix", "Dark mode defaults"],
      status: "PENDING_REVIEW",
      isFeatured: false,
      viewCount: 25,
      fileKey: prismPendingBundle.fileKey,
      fileSize: prismPendingBundle.fileSize,
    },
    {
      sellerId: kinetikSellerId,
      slug: "verdant-organic-shopify-pending",
      title: "Verdant Organic Shopify",
      categorySlug: "wellness",
      summary:
        "Earthy storefront template for organic supplements, matcha, and clean wellness brands.",
      description:
        "Subscription-ready Shopify OS 2.0 storefront with ingredient accordions and quiz funnel integration.",
      platform: "SHOPIFY",
      deliveryType: "TRANSFER",
      priceCents: 15900,
      compareAtCents: null,
      demoUrl: "https://kinetiklabs.example.com/verdant",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/c856ab54-ce43-402d-ba25-383e0d7e685a/good-vibes-squarespace-template.png?format=1000w",
      tags: ["Wellness", "Shopify", "Subscriptions"],
      features: ["Bundle builder layout", "Nutrition & FAQ blocks", "Collaborator transfer"],
      status: "PENDING_REVIEW",
      isFeatured: false,
      viewCount: 18,
    },
    // Seller Draft & Rejected States
    {
      sellerId: novaSellerId,
      slug: "horizon-portfolio-draft",
      title: "Horizon Dark Portfolio",
      categorySlug: "designer",
      summary:
        "Minimalist dark grid template currently in draft for architectural studios.",
      description:
        "In-progress Webflow template showcasing large-format architectural case studies.",
      platform: "WEBFLOW",
      deliveryType: "TRANSFER",
      priceCents: 13900,
      compareAtCents: null,
      demoUrl: "https://studionova.example.com/horizon",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/20b9bad3-232d-4276-9946-2d208e02c3e0/stories-squarespace-template.png?format=1000w",
      tags: ["Architecture", "Webflow", "Draft"],
      features: ["Full-bleed galleries", "Contact form"],
      status: "DRAFT",
      isFeatured: false,
      viewCount: 0,
    },
    {
      sellerId: kinetikSellerId,
      slug: "quickstart-onepager-rejected",
      title: "QuickStart OnePager",
      categorySlug: "sales-pages",
      summary:
        "Single-page HTML product teaser returned for accessibility contrast fixes.",
      description:
        "Lightweight static HTML landing template for micro-SaaS waitlist campaigns.",
      platform: "HTML",
      deliveryType: "DOWNLOAD",
      priceCents: 4900,
      compareAtCents: null,
      demoUrl: "https://kinetiklabs.example.com/quickstart",
      imageUrl:
        "https://images.squarespace-cdn.com/content/v1/5e4becf684e6d079db61533d/efd626fb-6145-4420-915b-81b7633b5070/perfectionist-squarespace-template.png?format=1000w",
      tags: ["HTML", "Waitlist"],
      features: ["Zero dependencies", "Responsive layout"],
      status: "REJECTED",
      rejectionReason: "Please include README setup steps and improve muted text contrast.",
      isFeatured: false,
      viewCount: 42,
    },
  ];

  const templateMap = new Map<
    string,
    { id: string; priceCents: number; deliveryType: DeliveryType; sellerId: string }
  >();

  for (const spec of templateSpecs) {
    const categoryId = categoriesBySlug.get(spec.categorySlug)!;
    const record = await prisma.template.upsert({
      where: { slug: spec.slug },
      update: {
        title: spec.title,
        summary: spec.summary,
        description: spec.description,
        platform: spec.platform,
        deliveryType: spec.deliveryType,
        priceCents: spec.priceCents,
        compareAtCents: spec.compareAtCents,
        demoUrl: spec.demoUrl,
        tags: spec.tags,
        features: spec.features,
        status: spec.status,
        rejectionReason: spec.rejectionReason ?? null,
        isFeatured: spec.isFeatured,
      },
      create: {
        sellerId: spec.sellerId,
        categoryId,
        title: spec.title,
        slug: spec.slug,
        summary: spec.summary,
        description: spec.description,
        platform: spec.platform,
        deliveryType: spec.deliveryType,
        priceCents: spec.priceCents,
        compareAtCents: spec.compareAtCents,
        demoUrl: spec.demoUrl,
        tags: spec.tags,
        features: spec.features,
        status: spec.status,
        rejectionReason: spec.rejectionReason ?? null,
        isFeatured: spec.isFeatured,
        publishedAt: spec.status === "PUBLISHED" ? daysAgo(29) : null,
        viewCount: spec.viewCount,
      },
    });

    templateMap.set(spec.slug, {
      id: record.id,
      priceCents: record.priceCents,
      deliveryType: record.deliveryType,
      sellerId: record.sellerId,
    });

    const mediaCount = await prisma.templateMedia.count({
      where: { templateId: record.id },
    });
    if (mediaCount === 0) {
      await prisma.templateMedia.create({
        data: {
          templateId: record.id,
          key: spec.imageUrl,
          alt: `${spec.title} preview`,
          sortOrder: 0,
        },
      });
    }

    await prisma.templateVersion.upsert({
      where: { templateId_version: { templateId: record.id, version: "1.0.0" } },
      update: {
        fileKey: spec.fileKey ?? null,
        fileSize: spec.fileSize ?? null,
        status: spec.status,
      },
      create: {
        templateId: record.id,
        version: "1.0.0",
        fileKey: spec.fileKey ?? null,
        fileSize: spec.fileSize ?? null,
        changelog: "Dummy seed v1.0.0",
        status: spec.status,
      },
    });
  }

  // 5. Coupons
  const coupons = [
    {
      sellerId: looksbaySellerId,
      code: "WELCOME20",
      type: "PERCENT" as const,
      value: 20,
      maxUses: 500,
    },
    {
      sellerId: novaSellerId,
      code: "NOVA15",
      type: "PERCENT" as const,
      value: 15,
      maxUses: 200,
    },
    {
      sellerId: kinetikSellerId,
      code: "KINETIK25",
      type: "FIXED" as const,
      value: 2500,
      maxUses: 100,
    },
  ];
  for (const c of coupons) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: { active: true },
      create: c,
    });
  }

  // 6. Rich 30-day Order Time-Series + Licenses + Fulfillments + Ledger + Refunds
  interface DummyOrderSpec {
    number: string;
    buyerEmail: string;
    templateSlug: string;
    daysBack: number;
    status: "PAID" | "REFUNDED";
    discountCents?: number;
    fulfillmentStatus?: FulfillmentStatus;
    fulfillmentBuyerEmail?: string;
    fulfillmentNote?: string;
    refundStatus?: "REQUESTED" | "APPROVED";
    refundReason?: string;
  }

  const orderSpecs: DummyOrderSpec[] = [
    {
      number: "LB-DUMMY-2027-01",
      buyerEmail: "elena@looksbay.com",
      templateSlug: "novasaas-boilerplate-pro",
      daysBack: 26,
      status: "PAID",
    },
    {
      number: "LB-DUMMY-2027-02",
      buyerEmail: "marcus@looksbay.com",
      templateSlug: "framefolio-agency-kit",
      daysBack: 24,
      status: "PAID",
      fulfillmentStatus: "DELIVERED",
      fulfillmentBuyerEmail: "marcus@looksbay.com",
      fulfillmentNote: "Webflow transfer accepted and verified.",
    },
    {
      number: "LB-DUMMY-2027-03",
      buyerEmail: "priya@looksbay.com",
      templateSlug: "shopcraft-headless-store",
      daysBack: 22,
      status: "PAID",
      fulfillmentStatus: "DELIVERED",
      fulfillmentBuyerEmail: "priya.shopify@looksbay.com",
      fulfillmentNote: "Theme ZIP and Shopify store invite sent.",
    },
    {
      number: "LB-DUMMY-2027-04",
      buyerEmail: "buyer@looksbay.com",
      templateSlug: "monodocs-developer-kit",
      daysBack: 19,
      status: "PAID",
    },
    {
      number: "LB-DUMMY-2027-05",
      buyerEmail: "elena@looksbay.com",
      templateSlug: "apex-nextjs-saas",
      daysBack: 17,
      status: "PAID",
    },
    {
      number: "LB-DUMMY-2027-06",
      buyerEmail: "marcus@looksbay.com",
      templateSlug: "lumiere-editorial-wp",
      daysBack: 14,
      status: "PAID",
    },
    {
      number: "LB-DUMMY-2027-07",
      buyerEmail: "priya@looksbay.com",
      templateSlug: "novasaas-boilerplate-pro",
      daysBack: 11,
      status: "PAID",
      discountCents: 1935,
    },
    {
      number: "LB-DUMMY-2027-08",
      buyerEmail: "buyer@looksbay.com",
      templateSlug: "framefolio-agency-kit",
      daysBack: 9,
      status: "PAID",
      fulfillmentStatus: "AWAITING_SELLER",
      fulfillmentBuyerEmail: "alex.webflow@looksbay.com",
      fulfillmentNote: "Please transfer to my agency Webflow workspace.",
    },
    {
      number: "LB-DUMMY-2027-09",
      buyerEmail: "elena@looksbay.com",
      templateSlug: "shopcraft-headless-store",
      daysBack: 6,
      status: "PAID",
      fulfillmentStatus: "AWAITING_BUYER",
    },
    {
      number: "LB-DUMMY-2027-10",
      buyerEmail: "marcus@looksbay.com",
      templateSlug: "novasaas-boilerplate-pro",
      daysBack: 5,
      status: "PAID",
    },
    {
      number: "LB-DUMMY-2027-11",
      buyerEmail: "priya@looksbay.com",
      templateSlug: "apex-nextjs-saas",
      daysBack: 4,
      status: "PAID",
    },
    {
      number: "LB-DUMMY-2027-12",
      buyerEmail: "elena@looksbay.com",
      templateSlug: "monodocs-developer-kit",
      daysBack: 3,
      status: "PAID",
      refundStatus: "REQUESTED",
      refundReason: "Accidental duplicate purchase by team member.",
    },
    {
      number: "LB-DUMMY-2027-13",
      buyerEmail: "marcus@looksbay.com",
      templateSlug: "apex-nextjs-saas",
      daysBack: 2,
      status: "PAID",
    },
    {
      number: "LB-DUMMY-2027-14",
      buyerEmail: "buyer@looksbay.com",
      templateSlug: "lumiere-editorial-wp",
      daysBack: 1,
      status: "PAID",
    },
    {
      number: "LB-DUMMY-2027-15",
      buyerEmail: "priya@looksbay.com",
      templateSlug: "novasaas-boilerplate-pro",
      daysBack: 0,
      status: "PAID",
    },
  ];

  const touchedTemplateIds = new Set<string>();

  for (const spec of orderSpecs) {
    const buyerId = userIdByEmail.get(spec.buyerEmail);
    const tpl = templateMap.get(spec.templateSlug);
    if (!buyerId || !tpl) continue;

    touchedTemplateIds.add(tpl.id);

    const existingOrder = await prisma.order.findUnique({
      where: { number: spec.number },
      select: { id: true },
    });
    if (existingOrder) continue;

    const paidAt = daysAgo(spec.daysBack);
    const availableAt = new Date(paidAt.getTime() + 14 * 24 * 60 * 60 * 1000);
    const discountCents = spec.discountCents ?? 0;
    const totalCents = Math.max(0, tpl.priceCents - discountCents);
    const commissionCents = Math.round((totalCents * 2000) / 10000);
    const sellerNetCents = totalCents - commissionCents;

    const order = await prisma.order.create({
      data: {
        number: spec.number,
        buyerId,
        templateId: tpl.id,
        status: spec.status,
        priceCents: tpl.priceCents,
        discountCents,
        totalCents,
        commissionRateBps: 2000,
        commissionCents,
        sellerNetCents,
        currency: "USD",
        provider: "mock",
        providerRef: `mock_ref_${spec.number.toLowerCase()}`,
        paidAt,
        createdAt: paidAt,
      },
    });

    await prisma.license.create({
      data: {
        key: `LB-KEY-${spec.number}`,
        orderId: order.id,
        userId: buyerId,
        templateId: tpl.id,
      },
    });

    await prisma.ledgerEntry.create({
      data: {
        sellerId: tpl.sellerId,
        type: "SALE_CREDIT",
        amountCents: sellerNetCents,
        availableAt,
        orderId: order.id,
      },
    });

    if (tpl.deliveryType === "TRANSFER" && spec.fulfillmentStatus) {
      await prisma.fulfillment.create({
        data: {
          orderId: order.id,
          status: spec.fulfillmentStatus,
          buyerEmail: spec.fulfillmentBuyerEmail ?? null,
          note: spec.fulfillmentNote ?? null,
          deliveredAt:
            spec.fulfillmentStatus === "DELIVERED" ? daysAgo(Math.max(0, spec.daysBack - 1)) : null,
        },
      });
    }

    if (spec.refundStatus && spec.refundReason) {
      await prisma.refundRequest.create({
        data: {
          orderId: order.id,
          reason: spec.refundReason,
          status: spec.refundStatus,
        },
      });
    }
  }

  // 7. Dummy Payouts (1 pending request + 1 completed payout)
  await prisma.payout.upsert({
    where: { id: "payout_dummy_req_01" },
    update: {},
    create: {
      id: "payout_dummy_req_01",
      sellerId: novaSellerId,
      amountCents: 15000,
      status: "REQUESTED",
      note: "Monthly creator payout request via Wise",
      createdAt: daysAgo(1),
    },
  });

  await prisma.payout.upsert({
    where: { id: "payout_dummy_paid_01" },
    update: {},
    create: {
      id: "payout_dummy_paid_01",
      sellerId: looksbaySellerId,
      amountCents: 5000,
      status: "PAID",
      reference: "WISE-TXN-2027-0091",
      note: "Settled creator withdrawal",
      createdAt: daysAgo(5),
      paidAt: daysAgo(4),
    },
  });

  await prisma.ledgerEntry.upsert({
    where: { id: "ledger_dummy_payout_01" },
    update: {},
    create: {
      id: "ledger_dummy_payout_01",
      sellerId: looksbaySellerId,
      type: "PAYOUT_DEBIT",
      amountCents: -5000,
      availableAt: daysAgo(5),
      payoutId: "payout_dummy_paid_01",
      createdAt: daysAgo(5),
    },
  });

  // 8. Dummy Reviews with Seller Replies
  const reviewSpecs = [
    {
      templateSlug: "novasaas-boilerplate-pro",
      userEmail: "elena@looksbay.com",
      rating: 5,
      comment: "Crisp dark dashboard layout and cleanly typed API layer.",
      sellerReply: "Thanks Elena! Glad the dark analytics components sped up your launch.",
    },
    {
      templateSlug: "novasaas-boilerplate-pro",
      userEmail: "priya@looksbay.com",
      rating: 5,
      comment: "Zero Tailwind hacks and super clean mobile drawer behavior.",
      sellerReply: null,
    },
    {
      templateSlug: "framefolio-agency-kit",
      userEmail: "marcus@looksbay.com",
      rating: 5,
      comment: "Webflow transfer took less than 2 hours. Clients love the case study grid.",
      sellerReply: "Appreciate the kind words Marcus!",
    },
    {
      templateSlug: "shopcraft-headless-store",
      userEmail: "priya@looksbay.com",
      rating: 4,
      comment: "Super snappy mobile drawer cart and straightforward OS 2.0 setup.",
      sellerReply: null,
    },
    {
      templateSlug: "lumiere-editorial-wp",
      userEmail: "buyer@looksbay.com",
      rating: 5,
      comment: "Clean Gutenberg theme with instant Lighthouse 99 score.",
      sellerReply: null,
    },
  ];

  for (const r of reviewSpecs) {
    const userId = userIdByEmail.get(r.userEmail);
    const tpl = templateMap.get(r.templateSlug);
    if (!userId || !tpl) continue;
    touchedTemplateIds.add(tpl.id);

    await prisma.review.upsert({
      where: { templateId_userId: { templateId: tpl.id, userId } },
      update: { rating: r.rating, comment: r.comment, sellerReply: r.sellerReply },
      create: {
        templateId: tpl.id,
        userId,
        rating: r.rating,
        comment: r.comment,
        sellerReply: r.sellerReply,
      },
    });
  }

  // Recompute salesCount & rating aggregates accurately
  for (const templateId of touchedTemplateIds) {
    const [paidOrdersCount, reviewsAgg] = await Promise.all([
      prisma.order.count({ where: { templateId, status: "PAID" } }),
      prisma.review.aggregate({
        where: { templateId, hidden: false },
        _avg: { rating: true },
        _count: { id: true },
      }),
    ]);

    await prisma.template.update({
      where: { id: templateId },
      data: {
        salesCount: paidOrdersCount,
        ratingAvg: Number((reviewsAgg._avg.rating ?? 0).toFixed(2)),
        ratingCount: reviewsAgg._count.id,
      },
    });
  }

  // 9. Wishlists
  const wishlistPairs: [string, string][] = [
    ["buyer@looksbay.com", "novasaas-boilerplate-pro"],
    ["buyer@looksbay.com", "shopcraft-headless-store"],
    ["elena@looksbay.com", "framefolio-agency-kit"],
  ];
  for (const [email, slug] of wishlistPairs) {
    const userId = userIdByEmail.get(email);
    const tpl = templateMap.get(slug);
    if (!userId || !tpl) continue;
    await prisma.wishlistItem.upsert({
      where: { userId_templateId: { userId, templateId: tpl.id } },
      update: {},
      create: { userId, templateId: tpl.id },
    });
  }

  // 10. Support Tickets & Conversation Threads
  const buyerId = userIdByEmail.get("buyer@looksbay.com")!;
  const elenaId = userIdByEmail.get("elena@looksbay.com")!;
  const novaUserId = userIdByEmail.get("nova@looksbay.com")!;
  const adminUserId = userIdByEmail.get("admin@looksbay.com")!;
  const framefolioId = templateMap.get("framefolio-agency-kit")?.id ?? null;
  const novasaasId = templateMap.get("novasaas-boilerplate-pro")?.id ?? null;

  await prisma.ticket.upsert({
    where: { id: "ticket_dummy_01" },
    update: {},
    create: {
      id: "ticket_dummy_01",
      userId: buyerId,
      templateId: framefolioId,
      subject: "Webflow workspace transfer timing question",
      status: "OPEN",
      messages: {
        create: [
          {
            id: "tmsg_dummy_01",
            authorId: buyerId,
            body: "Hi team, I submitted alex.webflow@looksbay.com for Framefolio transfer. When should I expect the invite?",
          },
        ],
      },
    },
  });

  await prisma.ticket.upsert({
    where: { id: "ticket_dummy_02" },
    update: {},
    create: {
      id: "ticket_dummy_02",
      userId: elenaId,
      templateId: novasaasId,
      subject: "Next.js 16 environment variable setup help",
      status: "ANSWERED",
      messages: {
        create: [
          {
            id: "tmsg_dummy_02",
            authorId: elenaId,
            body: "Where do I configure Tailwind custom tokens inside NovaSaaS Boilerplate Pro?",
          },
          {
            id: "tmsg_dummy_03",
            authorId: novaUserId,
            body: "Open src/app/globals.css — all semantic CSS custom properties live under @theme inline.",
          },
        ],
      },
    },
  });

  // 11. Sample Audit Log
  await prisma.auditLog.upsert({
    where: { id: "audit_dummy_seed_01" },
    update: {},
    create: {
      id: "audit_dummy_seed_01",
      actorId: adminUserId,
      action: "SELLER_APPROVED",
      entity: "SellerProfile",
      entityId: novaSellerId,
      meta: { handle: "studio-nova", seeded: true },
    },
  });

  console.log("");
  console.log("Dummy seed completed successfully!");
  console.log("------------------------------------------------------------");
  console.log("Admins:");
  console.log("  admin@looksbay.com            / AdminPassword123!");
  console.log("  ops@looksbay.com              / AdminPassword123!");
  console.log("Sellers (Approved):");
  console.log("  studio@looksbay.com           / SellerPassword123! (@looksbay-studio)");
  console.log("  nova@looksbay.com             / SellerPassword123! (@studio-nova)");
  console.log("  kinetik@looksbay.com          / SellerPassword123! (@kinetik-labs)");
  console.log("Seller Applicants (Pending / Rejected):");
  console.log("  applicant@looksbay.com        / SellerPassword123! (PENDING)");
  console.log("  rejected-seller@looksbay.com  / SellerPassword123! (REJECTED)");
  console.log("Buyers / Users:");
  console.log("  buyer@looksbay.com            / BuyerPassword123!");
  console.log("  elena@looksbay.com            / BuyerPassword123!");
  console.log("  marcus@looksbay.com           / BuyerPassword123!");
  console.log("  priya@looksbay.com            / BuyerPassword123!");
  console.log("Coupons:");
  console.log("  WELCOME20 (20% off), NOVA15 (15% off), KINETIK25 ($25 off)");
  console.log("Re-run command anytime:");
  console.log("  pnpm db:seed:dummy");
}

main()
  .catch((err) => {
    console.error("Dummy seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
