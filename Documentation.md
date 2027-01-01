# Looksbay Template Marketplace: Build Documentation

Product plan and technical specification for looksbay.com · Version 1.0 · 1 January 2027

## 0. How to use this document with an AI coding agent

This is the single source of truth. Save it in the repository as `docs/SPEC.md`, and copy the rules below into `AGENTS.md` (or `CLAUDE.md`) at the root. Build one phase at a time (section 17). Never ask the AI to build everything in one prompt.

**Rules for the AI agent**

1. Follow this spec. If something is missing or contradictory, ask before inventing it.
2. TypeScript strict mode everywhere. No `any`.
3. Every request body, query and param is validated with a Zod schema from `packages/shared`. Web and API import the same schema.
4. Money is always an integer in cents (USD). Never use floats.
5. Authorization is enforced in the API. Hiding a button in the UI is not security.
6. Never trust `price`, `role`, `sellerId` or `userId` sent by the client.
7. Business logic lives in services, not in route handlers.
8. Every list endpoint is paginated.
9. Every phase ends with passing `pnpm lint`, `pnpm typecheck` and `pnpm test`.
10. Do not add dependencies outside section 2 without asking.

## 1. Product overview

Looksbay sells website templates. The marketplace lets approved sellers publish templates and lets users buy them. Today the site sells Looksbay’s own Squarespace templates and offers agency services. Agency pages (services, portfolio, blog, contact) stay as they are and are outside this spec. The existing `/templates` and `/templates/[slug]` URLs must be kept for SEO.

| Role | Who | Can do |
| --- | --- | --- |
| Guest | Not signed in | Browse, search, view details and live demos |
| Buyer (`USER`) | Any registered account | Buy, download, review, wishlist, open support tickets |
| Seller (`SELLER`) | Approved applicant | Everything a buyer can, plus publish templates, see sales, request payouts |
| Admin (`ADMIN`) | Looksbay team | Approve sellers and templates, manage users, orders, refunds, payouts, settings |

An admin role is required even though there are two customer types, because someone has to review uploads, refunds and payouts.

**Delivery types** (one per template)

- `DOWNLOAD`: code or file templates (Next.js, HTML, WordPress theme). Buyer downloads a ZIP.
- `TRANSFER`: hosted-platform templates (Squarespace, Wix, Webflow) that cannot be shipped as a ZIP. The buyer submits the account email, the seller transfers or duplicates the site, then marks it delivered.

**Default business rules** (editable by admin in settings)

- Platform commission: 20%. Example: a $180.00 sale gives the platform $36.00 and the seller $144.00.
- Seller earnings are held for 14 days before they can be withdrawn.
- Minimum payout: $50.00.
- One license per template per purchase. No subscriptions in v1.
- A `DOWNLOAD` template cannot be bought twice by the same user.

## 2. Technology stack

| Layer | Technology |
| --- | --- |
| Monorepo | pnpm workspaces + Turborepo |
| Language | TypeScript (strict), Node.js 24 LTS |
| Web | Next.js 16 (App Router), React 19 |
| UI | Tailwind CSS 4, shadcn/ui, lucide-react, Recharts |
| Server state | TanStack Query v5 |
| Tables | TanStack Table v8 (server-side pagination, sorting, filtering) |
| Forms | React Hook Form + Zod |
| API | Node.js + Express 5 (REST) |
| ORM | Prisma 7 with `@prisma/adapter-pg` |
| Database | PostgreSQL 17 |
| Auth | Better Auth (email/password, Google, email verification, admin plugin) |
| File storage | S3-compatible (Cloudflare R2 recommended) with signed URLs |
| Email | Resend + React Email |
| Payments | Provider interface (section 11) |
| Testing | Vitest, Supertest, Playwright |
| Logging | Pino, Sentry |
| Local infra | Docker Compose (PostgreSQL) |

**Version warning:** pin Prisma to major version 7. The Better Auth docs say its adapter does not yet support Prisma 8, and an unpinned install can pull the Prisma 8 release candidate.

## 3. Monorepo architecture

```plain
looksbay/
├─ apps/
│  ├─ frontend/                      # Next.js
│  │  ├─ src/app/
│  │  │  ├─ (public)/           # home, templates, sellers, legal
│  │  │  ├─ (auth)/             # login, register, reset
│  │  │  ├─ dashboard/          # buyer
│  │  │  ├─ seller/             # seller panel
│  │  │  └─ admin/              # admin panel
│  │  ├─ src/features/<domain>/ # components, hooks, api calls
│  │  ├─ src/components/        # app-wide components, DataTable
│  │  ├─ src/lib/               # api-client, auth-client, query-client
│  │  └─ src/proxy.ts           # optimistic auth redirects
│  └─ server/                      # Express
│     └─ src/
│        ├─ server.ts  app.ts  env.ts
│        ├─ middleware/         # auth, role, validate, error, rate-limit
│        ├─ modules/<domain>/   # *.routes.ts, *.controller.ts, *.service.ts, *.test.ts
│        ├─ providers/          # payment, storage, email
│        └─ jobs/               # scheduled tasks
├─ packages/
│  ├─ db/                       # prisma/schema.prisma, prisma.config.ts, client, seed
│  ├─ auth/                     # Better Auth server config
│  ├─ shared/                   # Zod schemas, types, enums, error codes
│  ├─ ui/                       # shadcn components
│  └─ config/                   # tsconfig, eslint, prettier presets
├─ docs/SPEC.md
├─ AGENTS.md
├─ docker-compose.yml
├─ pnpm-workspace.yaml
├─ turbo.json
└─ .env.example
```

**Dependency direction:** `apps/*` may import `packages/*`. Packages never import apps. `web` must never import `db` or `auth`; it talks to the API over HTTP.

```yaml
# pnpm-workspace.yaml
packages:
  - "apps/*"
  - "packages/*"
```

```json
// turbo.json
{
  "tasks": {
    "build": { "dependsOn": ["^build"], "outputs": [".next/**", "!.next/cache/**", "dist/**"] },
    "dev": { "cache": false, "persistent": true },
    "lint": {},
    "typecheck": { "dependsOn": ["^build"] },
    "test": { "dependsOn": ["^build"] }
  }
}
```

Workspace package names: `@looksbay/db`, `@looksbay/auth`, `@looksbay/shared`, `@looksbay/ui`, `@looksbay/config`.

## 4. System design and authentication

```mermaid
flowchart LR
  B[Browser] --> W[Next.js web]
  W -->|"/api/* rewrite"| A[Express API]
  A --> D[(PostgreSQL)]
  A --> S[R2 / S3]
  A --> E[Resend]
  P[Payment provider] -->|webhook| A
  B -->|signed URL| S
```

The web app proxies `/api/:path*` to the API using Next.js rewrites, so the session cookie is first-party and there are no cross-domain cookie problems.

**Auth setup**

- `packages/auth` exports `auth = betterAuth({...})` using `prismaAdapter(prisma, { provider: "postgresql" })`.
- `baseURL` is the public web URL. `trustedOrigins` lists only your domains.
- Extra user field `role` (`USER | SELLER | ADMIN`, default `USER`, `input: false`). Configure the admin plugin to use these exact role names.
- Require email verification before checkout or seller application.
- In Express 5 mount the handler **before** `express.json()`:

```ts
app.all("/api/auth/*splat", toNodeHandler(auth));
app.use("/api/v1/webhooks", webhookRouter); // raw body
app.use(express.json({ limit: "1mb" }));
app.use("/api/v1", apiRouter);
```

- `requireAuth` calls `auth.api.getSession({ headers: fromNodeHeaders(req.headers) })`, rejects banned users and sets `req.user`.
- `requireRole("SELLER", "ADMIN")` checks the role from the database session.
- `requireActiveSeller` also checks `SellerProfile.status = APPROVED`.
- `proxy.ts` in Next.js only redirects visitors without a session cookie. Each protected layout then verifies the session and role on the server, and the API verifies again.

## 5. Page map

Every page needs loading, empty, error and mobile states.

### Public and auth pages

| Route | Content and actions |
| --- | --- |
| `/` | Existing agency home, plus featured and latest templates |
| `/templates` | Search, filters (category, platform, price), sort, pagination. Filters stay in the URL |
| `/templates/[slug]` | Gallery, live demo, price, features, reviews, seller card, Buy, Wishlist |
| `/categories/[slug]` | Templates in one category |
| `/sellers/[handle]` | Seller bio, rating, templates |
| `/become-a-seller` | Benefits, commission, application call to action |
| `/checkout/[slug]` | Summary, coupon, terms checkbox, pay |
| `/checkout/success`, `/checkout/cancel` | Order status (success page polls the order; it never marks it paid) |
| `/login`, `/register` | Email and Google |
| `/verify-email`, `/forgot-password`, `/reset-password` | Account recovery |
| `/terms`, `/privacy`, `/refund-policy`, `/license`, `/seller-agreement` | Legal |

### Buyer dashboard (`/dashboard`)

| Route | Content and actions |
| --- | --- |
| `/dashboard` | Total spent, orders, templates owned, pending transfers, recent orders |
| `/dashboard/purchases` | Owned templates: download, view license, submit transfer email |
| `/dashboard/orders` | Orders table |
| `/dashboard/orders/[id]` | Detail, invoice, fulfillment status, request refund |
| `/dashboard/wishlist` | Saved templates |
| `/dashboard/reviews` | Create, edit, delete own reviews |
| `/dashboard/tickets`, `/dashboard/tickets/[id]` | Support conversations |
| `/dashboard/settings` | Profile, password, sessions, become a seller |

### Seller panel (`/seller`)

| Route | Content and actions |
| --- | --- |
| `/seller/apply` | Application form and status (open to `USER`) |
| `/seller` | Revenue, sales, views, conversion, average rating, available balance, chart, top templates |
| `/seller/templates` | Table by status: edit, submit, unpublish, delete draft |
| `/seller/templates/new` | Wizard: details, pricing, media, file or transfer info, review |
| `/seller/templates/[id]` | Edit, version upload, rejection notes, per-template stats |
| `/seller/sales` | Sales with gross, commission, net |
| `/seller/fulfillments` | Pending transfers, mark delivered |
| `/seller/reviews` | Read and reply |
| `/seller/coupons` | Create and disable coupons for own templates |
| `/seller/payouts` | Balance, ledger, request payout, history |
| `/seller/tickets` | Buyer questions |
| `/seller/settings` | Public profile, handle, payout method |

### Admin panel (`/admin`)

| Route | Content and actions |
| --- | --- |
| `/admin` | Gross sales, commission, new users, pending reviews and payouts, charts |
| `/admin/users` | Search, ban, unban, view |
| `/admin/sellers` | Approve, reject, suspend |
| `/admin/templates` | Review queue: approve, reject with reason, feature, suspend |
| `/admin/categories` | CRUD |
| `/admin/orders` | View, refund |
| `/admin/refunds` | Approve or reject requests |
| `/admin/payouts` | Approve, mark paid with reference, reject |
| `/admin/reviews` | Hide or restore |
| `/admin/tickets` | All tickets |
| `/admin/settings` | Commission, hold days, minimum payout |
| `/admin/audit-logs` | Every admin action |

The current site already links to `/admin`. Replace or migrate it; do not run two admin systems.

## 6. Core workflows and state machines

| Entity | Transitions |
| --- | --- |
| Seller application | `PENDING → APPROVED` or `REJECTED`; `APPROVED ↔ SUSPENDED`; `REJECTED → PENDING` on reapply |
| Template | `DRAFT → PENDING_REVIEW → PUBLISHED` or `REJECTED → PENDING_REVIEW`; `PUBLISHED ↔ UNPUBLISHED`; any `→ SUSPENDED` (admin) |
| Order | `PENDING → PAID → REFUNDED`; `PENDING → FAILED` or `EXPIRED` |
| Fulfillment | `AWAITING_BUYER → AWAITING_SELLER → DELIVERED` |
| Payout | `REQUESTED → APPROVED → PAID`; `REQUESTED` or `APPROVED → REJECTED` |

**Purchase flow**

1. API loads the published template and computes the price and coupon on the server.
2. API creates a `PENDING` order and a provider checkout session.
3. The provider webhook confirms payment. Verify the signature, amount, currency and event ID.
4. In one database transaction: mark the order `PAID`, create the license, fulfillment and seller ledger credit, increment sales count and coupon use.
5. Send receipt and seller notification emails after the transaction commits.

A 100% discount or free template skips the provider and runs step 4 directly.

**Template versioning:** editing a published template’s file or price-critical content creates a new `TemplateVersion` that must be approved. The old approved version stays live until then.

**Refund:** set the order `REFUNDED`, revoke the license and add a `REFUND_DEBIT` ledger entry. A seller balance may go negative.

## 7. Database schema (Prisma 7)

The four auth models follow Better Auth’s core schema. After configuring auth, run `npx auth@latest generate` and reconcile its output with this file, keeping the custom relations.

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql" // URL is set in prisma.config.ts
}

enum Role { USER SELLER ADMIN }
enum SellerStatus { PENDING APPROVED REJECTED SUSPENDED }
enum TemplateStatus { DRAFT PENDING_REVIEW PUBLISHED REJECTED UNPUBLISHED SUSPENDED }
enum DeliveryType { DOWNLOAD TRANSFER }
enum Platform { SQUARESPACE WORDPRESS SHOPIFY WIX WEBFLOW NEXTJS HTML OTHER }
enum OrderStatus { PENDING PAID FAILED EXPIRED REFUNDED }
enum FulfillmentStatus { AWAITING_BUYER AWAITING_SELLER DELIVERED }
enum LedgerType { SALE_CREDIT REFUND_DEBIT PAYOUT_DEBIT PAYOUT_REVERSAL ADJUSTMENT }
enum PayoutStatus { REQUESTED APPROVED PAID REJECTED }
enum RefundStatus { REQUESTED APPROVED REJECTED }
enum DiscountType { PERCENT FIXED }
enum TicketStatus { OPEN ANSWERED CLOSED }

// ---------- Auth ----------
model User {
  id            String    @id
  name          String
  email         String    @unique
  emailVerified Boolean   @default(false)
  image         String?
  role          Role      @default(USER)
  banned        Boolean   @default(false)
  banReason     String?
  banExpires    DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  sessions      Session[]
  accounts      Account[]
  sellerProfile SellerProfile?
  orders        Order[]
  licenses      License[]
  reviews       Review[]
  wishlist      WishlistItem[]
  tickets       Ticket[]
  messages      TicketMessage[]
  auditLogs     AuditLog[]
}

model Session {
  id             String   @id
  userId         String
  token          String   @unique
  expiresAt      DateTime
  ipAddress      String?
  userAgent      String?
  impersonatedBy String?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  user           User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId])
}

model Account {
  id                    String    @id
  userId                String
  accountId             String
  providerId            String
  accessToken           String?
  refreshToken          String?
  idToken               String?
  accessTokenExpiresAt  DateTime?
  refreshTokenExpiresAt DateTime?
  scope                 String?
  password              String?
  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @updatedAt
  user                  User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId])
}

model Verification {
  id         String   @id
  identifier String
  value      String
  expiresAt  DateTime
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
  @@index([identifier])
}

// ---------- Marketplace ----------
model SellerProfile {
  id              String       @id @default(cuid())
  userId          String       @unique
  handle          String       @unique
  displayName     String
  bio             String?
  website         String?
  portfolioUrl    String?
  status          SellerStatus @default(PENDING)
  rejectionReason String?
  payoutMethod    Json?        // encrypted at application level
  createdAt       DateTime     @default(now())
  updatedAt       DateTime     @updatedAt
  user            User         @relation(fields: [userId], references: [id])
  templates       Template[]
  ledger          LedgerEntry[]
  payouts         Payout[]
  coupons         Coupon[]
}

model Category {
  id        String     @id @default(cuid())
  name      String     @unique
  slug      String     @unique
  sortOrder Int        @default(0)
  templates Template[]
}

model Template {
  id              String         @id @default(cuid())
  sellerId        String
  categoryId      String
  title           String
  slug            String         @unique
  summary         String
  description     String
  platform        Platform
  deliveryType    DeliveryType
  priceCents      Int
  compareAtCents  Int?
  demoUrl         String?
  tags            String[]
  features        String[]
  status          TemplateStatus @default(DRAFT)
  rejectionReason String?
  isFeatured      Boolean        @default(false)
  viewCount       Int            @default(0)
  salesCount      Int            @default(0)
  ratingAvg       Float          @default(0)
  ratingCount     Int            @default(0)
  publishedAt     DateTime?
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt
  seller          SellerProfile  @relation(fields: [sellerId], references: [id])
  category        Category       @relation(fields: [categoryId], references: [id])
  media           TemplateMedia[]
  versions        TemplateVersion[]
  orders          Order[]
  licenses        License[]
  reviews         Review[]
  wishlist        WishlistItem[]
  tickets         Ticket[]
  @@index([status, categoryId])
  @@index([sellerId, status])
}

model TemplateMedia {
  id         String   @id @default(cuid())
  templateId String
  key        String
  alt        String?
  sortOrder  Int      @default(0)
  template   Template @relation(fields: [templateId], references: [id], onDelete: Cascade)
}

model TemplateVersion {
  id         String         @id @default(cuid())
  templateId String
  version    String
  fileKey    String?        // null for TRANSFER
  fileSize   Int?
  changelog  String?
  changes    Json?          // pending price or content changes
  status     TemplateStatus @default(PENDING_REVIEW)
  createdAt  DateTime       @default(now())
  template   Template       @relation(fields: [templateId], references: [id], onDelete: Cascade)
  @@unique([templateId, version])
}

model Order {
  id                String      @id @default(cuid())
  number            String      @unique
  buyerId           String
  templateId        String
  status            OrderStatus @default(PENDING)
  priceCents        Int
  discountCents     Int         @default(0)
  totalCents        Int
  commissionRateBps Int         // 2000 = 20%, snapshot at purchase
  commissionCents   Int
  sellerNetCents    Int
  currency          String      @default("USD")
  couponId          String?
  provider          String?
  providerRef       String?     @unique
  paidAt            DateTime?
  createdAt         DateTime    @default(now())
  buyer             User        @relation(fields: [buyerId], references: [id])
  template          Template    @relation(fields: [templateId], references: [id])
  coupon            Coupon?     @relation(fields: [couponId], references: [id])
  license           License?
  fulfillment       Fulfillment?
  refund            RefundRequest?
  @@index([buyerId, createdAt])
  @@index([templateId, status])
}

model License {
  id         String    @id @default(cuid())
  key        String    @unique
  orderId    String    @unique
  userId     String
  templateId String
  revokedAt  DateTime?
  createdAt  DateTime  @default(now())
  order      Order     @relation(fields: [orderId], references: [id])
  user       User      @relation(fields: [userId], references: [id])
  template   Template  @relation(fields: [templateId], references: [id])
  @@index([userId, templateId])
}

model Fulfillment {
  id          String            @id @default(cuid())
  orderId     String            @unique
  status      FulfillmentStatus @default(AWAITING_BUYER)
  buyerEmail  String?
  note        String?
  deliveredAt DateTime?
  order       Order             @relation(fields: [orderId], references: [id])
}

model RefundRequest {
  id        String       @id @default(cuid())
  orderId   String       @unique
  reason    String
  status    RefundStatus @default(REQUESTED)
  adminNote String?
  createdAt DateTime     @default(now())
  order     Order        @relation(fields: [orderId], references: [id])
}

model LedgerEntry {
  id          String        @id @default(cuid())
  sellerId    String
  type        LedgerType
  amountCents Int           // positive = credit, negative = debit
  availableAt DateTime
  orderId     String?
  payoutId    String?
  createdAt   DateTime      @default(now())
  seller      SellerProfile @relation(fields: [sellerId], references: [id])
  @@unique([orderId, type])
  @@index([sellerId, availableAt])
}

model Payout {
  id          String        @id @default(cuid())
  sellerId    String
  amountCents Int
  status      PayoutStatus  @default(REQUESTED)
  reference   String?
  note        String?
  createdAt   DateTime      @default(now())
  paidAt      DateTime?
  seller      SellerProfile @relation(fields: [sellerId], references: [id])
}

model Coupon {
  id        String        @id @default(cuid())
  sellerId  String
  code      String        @unique
  type      DiscountType
  value     Int           // percent or cents
  maxUses   Int?
  usedCount Int           @default(0)
  expiresAt DateTime?
  active    Boolean       @default(true)
  seller    SellerProfile @relation(fields: [sellerId], references: [id])
  orders    Order[]
}

model Review {
  id          String   @id @default(cuid())
  templateId  String
  userId      String
  rating      Int
  comment     String
  sellerReply String?
  hidden      Boolean  @default(false)
  createdAt   DateTime @default(now())
  template    Template @relation(fields: [templateId], references: [id])
  user        User     @relation(fields: [userId], references: [id])
  @@unique([templateId, userId])
}

model WishlistItem {
  userId     String
  templateId String
  createdAt  DateTime @default(now())
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  template   Template @relation(fields: [templateId], references: [id], onDelete: Cascade)
  @@id([userId, templateId])
}

model Ticket {
  id         String       @id @default(cuid())
  userId     String
  templateId String?
  subject    String
  status     TicketStatus @default(OPEN)
  createdAt  DateTime     @default(now())
  updatedAt  DateTime     @updatedAt
  user       User         @relation(fields: [userId], references: [id])
  template   Template?    @relation(fields: [templateId], references: [id])
  messages   TicketMessage[]
}

model TicketMessage {
  id        String   @id @default(cuid())
  ticketId  String
  authorId  String
  body      String
  createdAt DateTime @default(now())
  ticket    Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  author    User     @relation(fields: [authorId], references: [id])
}

model Setting {
  key   String @id
  value Json
}

model WebhookEvent {
  id        String   @id // provider event id
  provider  String
  type      String
  createdAt DateTime @default(now())
}

model AuditLog {
  id        String   @id @default(cuid())
  actorId   String
  action    String
  entity    String
  entityId  String
  meta      Json?
  createdAt DateTime @default(now())
  actor     User     @relation(fields: [actorId], references: [id])
}
```

## 8. API conventions

- Base path `/api/v1`. Auth routes are under `/api/auth/*` and are provided by Better Auth.
- Success: `{ "success": true, "data": ..., "meta": { "page": 1, "pageSize": 20, "total": 95 } }`
- Error: `{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "fields": {} } }`
- Status codes: 200, 201, 204, 400, 401, 403, 404, 409, 422, 429, 500.
- Codes: `VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `ALREADY_OWNED`, `INVALID_STATE`, `INSUFFICIENT_BALANCE`, `COUPON_INVALID`, `RATE_LIMITED`.
- List query: `?page=1&pageSize=20&sort=createdAt:desc&q=text&status=PAID`. `pageSize` max 100. Sort fields are allow-listed.
- A record owned by someone else returns 404.

## 9. API routes

Access: P = public, U = signed in, S = approved seller, A = admin. All paths start with `/api/v1`.

### Catalog (public)

| Method and path | Access | Purpose / input |
| --- | --- | --- |
| `GET /templates` | P | `q, category, platform, minPrice, maxPrice, sort, page` |
| `GET /templates/:slug` | P | Published template detail |
| `POST /templates/:slug/view` | P | Count a view, rate limited |
| `GET /templates/:slug/reviews` | P | Visible reviews |
| `GET /categories` | P | All categories |
| `GET /sellers/:handle` | P | Public profile and templates |

### Buyer

| Method and path | Access | Purpose / input |
| --- | --- | --- |
| `GET, PATCH /me` | U | Profile: `name, image` |
| `GET /me/overview` | U | Dashboard stats |
| `POST /checkout/quote` | U | `templateId, couponCode?` returns totals |
| `POST /checkout` | U | `templateId, couponCode?, acceptTerms` returns `orderId, checkoutUrl` |
| `GET /me/orders`, `GET /me/orders/:id` | U | Order list and detail |
| `GET /me/orders/:id/invoice` | U | PDF invoice |
| `GET /me/licenses` | U | Owned templates |
| `POST /me/licenses/:id/download` | U | Signed URL, 5 minute expiry |
| `PATCH /me/fulfillments/:id` | U | `buyerEmail` |
| `POST /me/orders/:id/refund-request` | U | `reason` |
| `GET /me/wishlist` | U | Saved templates |
| `PUT, DELETE /me/wishlist/:templateId` | U | Add or remove |
| `GET /me/reviews` | U | Own reviews |
| `PUT, DELETE /me/reviews/:templateId` | U | `rating 1-5, comment`; requires active license |
| `GET, POST /tickets` | U | List own, create: `subject, body, templateId?` |
| `GET /tickets/:id` | U | Owner, related seller or admin |
| `POST /tickets/:id/messages` | U | `body` |
| `PATCH /tickets/:id` | U | `status` |

### Seller

| Method and path | Access | Purpose / input |
| --- | --- | --- |
| `GET /seller/application` | U | Application status |
| `POST /seller/application` | U | `handle, displayName, bio, portfolioUrl, acceptAgreement` |
| `GET, PATCH /seller/profile` | S | Public profile and payout method |
| `GET /seller/overview` | S | `range=7d,30d,90d,1y` stats and chart series |
| `GET, POST /seller/templates` | S | List, create draft |
| `GET, PATCH, DELETE /seller/templates/:id` | S | Delete only a never-sold draft |
| `POST /seller/uploads/presign` | S | `kind, fileName, mime, size` returns `url, key` |
| `POST /seller/templates/:id/media` | S | `key, alt` |
| `DELETE /seller/templates/:id/media/:mediaId` | S | Remove image |
| `POST /seller/templates/:id/versions` | S | `version, fileKey, changelog` |
| `POST /seller/templates/:id/submit` | S | Send to review |
| `POST /seller/templates/:id/unpublish` | S | Stop selling |
| `GET /seller/sales` | S | Sales table |
| `GET /seller/fulfillments` | S | Pending transfers |
| `POST /seller/fulfillments/:id/deliver` | S | `note` |
| `GET /seller/reviews` | S | Reviews on own templates |
| `POST /seller/reviews/:id/reply` | S | `reply` |
| `GET, POST /seller/coupons` | S | List, create |
| `PATCH /seller/coupons/:id` | S | `active, maxUses, expiresAt` |
| `GET /seller/balance` | S | `pending, available, lifetime` |
| `GET /seller/ledger` | S | Ledger table |
| `GET, POST /seller/payouts` | S | History, request `amountCents` |
| `GET /seller/tickets` | S | Buyer questions |

### Admin

| Method and path | Purpose |
| --- | --- |
| `GET /admin/overview` | Platform stats |
| `GET /admin/users` | List users |
| `POST /admin/users/:id/ban`, `/unban` | Moderate |
| `GET /admin/sellers` | Applications and sellers |
| `POST /admin/sellers/:id/approve`, `/reject`, `/suspend` | Also updates `User.role` |
| `GET /admin/templates`, `GET /admin/templates/:id` | Review queue and detail |
| `POST /admin/templates/:id/approve`, `/reject`, `/suspend` | Moderate (`reason` required to reject or suspend) |
| `PATCH /admin/templates/:id/feature` | `isFeatured` |
| `POST /admin/versions/:id/approve`, `/reject` | Review updates |
| `GET, POST /admin/categories`; `PATCH, DELETE /admin/categories/:id` | Categories |
| `GET /admin/orders`, `GET /admin/orders/:id` | Orders |
| `GET /admin/refunds`; `POST /admin/refunds/:id/approve`, `/reject` | Refunds |
| `GET /admin/payouts`; `POST /admin/payouts/:id/approve`, `/mark-paid`, `/reject` | Payouts |
| `GET /admin/reviews`; `PATCH /admin/reviews/:id` | Hide or restore |
| `GET /admin/tickets` | All tickets |
| `GET, PATCH /admin/settings` | `commissionBps, holdDays, minPayoutCents` |
| `GET /admin/audit-logs` | Audit trail |

### System

| Method and path | Purpose |
| --- | --- |
| `POST /api/v1/webhooks/:provider` | Payment events, signature verified, idempotent |
| `GET /health`, `GET /ready` | Liveness and database check |

## 10. Backend implementation rules

- Layering: route (middleware) → controller (HTTP) → service (rules, transactions) → Prisma.
- One central error handler maps `AppError(code, status)`, Zod and Prisma errors.
- Seller queries always filter by the `sellerId` derived from the session.
- Payout requests run in a serializable transaction: recompute the available balance, create the payout and write the `PAYOUT_DEBIT` together. Rejection writes `PAYOUT_REVERSAL`.
- Available balance = sum of ledger entries with `availableAt <= now()`. Debits use `availableAt = now()`.
- A refund during the hold period must also cancel the held amount: give the `REFUND_DEBIT` the same `availableAt` as the original credit.
- Scheduled jobs: expire `PENDING` orders after 24 hours, delete orphan uploads, remind sellers of undelivered transfers after 48 hours.

## 11. Payments and payouts

Check this before writing payment code: as far as I know, Stripe does not onboard businesses registered in Bangladesh, and merchant-of-record services often prohibit third-party marketplaces. Confirm your legal entity and provider approval first.

```ts
interface PaymentProvider {
  createCheckout(input: CheckoutInput): Promise<{ url: string; providerRef: string }>;
  verifyWebhook(rawBody: Buffer, headers: Headers): Promise<PaymentEvent>;
  refund(providerRef: string, amountCents: number): Promise<void>;
}
```

- Development: a `MockProvider` with a test checkout page, disabled in production.
- Production: one adapter for the approved provider. A local gateway such as SSLCommerz is an option for Bangladeshi buyers; verify its USD and marketplace terms.
- Seller payouts in v1 are manual: the seller requests, the admin sends the money outside the system and records the reference.

## 12. File storage and upload security

- Private bucket for template ZIPs, public bucket for images.
- Upload through presigned URLs. Limits: ZIP 200 MB, image 5 MB (JPEG, PNG, WebP). No SVG uploads.
- The server generates object keys, then verifies size and type after upload.
- Scan ZIPs for malware; reject executables and path traversal entries. Never extract or run uploads on the API server.
- Downloads require an active, non-revoked license.

## 13. Frontend architecture

- Server Components for public SEO pages; Client Components with TanStack Query for dashboards.
- One `apiClient` in `src/lib` that sends credentials, unwraps `data` and throws a typed `ApiError`.
- Query key factory per feature:

```ts
export const templateKeys = {
  all: ["templates"] as const,
  list: (params: TemplateListParams) => [...templateKeys.all, "list", params] as const,
  detail: (slug: string) => [...templateKeys.all, "detail", slug] as const,
};
```

- Mutations invalidate the affected keys and show a toast.
- One reusable `DataTable` with `manualPagination`, `manualSorting` and `manualFiltering`. Page, sort and filters live in URL search params. Use `placeholderData: keepPreviousData`.
- SEO: metadata per template, Open Graph images, sitemap, robots, Product structured data.
- Accessibility: keyboard navigation, labels, visible focus, alt text.

## 14. Security checklist

- Helmet, strict CORS, rate limits (stricter on auth, checkout, upload, tickets).
- CSRF: same-site cookies plus an `Origin` check on every state-changing request.
- Sanitize any rich text. Validate `demoUrl` as `https` and open it with `rel="noopener noreferrer"`.
- Encrypt payout details. Never log passwords, tokens or payout data.
- Audit log every admin action.
- Daily database backups, with a tested restore.

## 15. Environment variables and local setup

```bash
# .env.example
NODE_ENV=development
DATABASE_URL=postgresql://looksbay:looksbay@localhost:5432/looksbay
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
WEB_URL=http://localhost:3000
API_PORT=4000
API_INTERNAL_URL=http://localhost:4000
NEXT_PUBLIC_APP_URL=http://localhost:3000
S3_ENDPOINT=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
S3_PRIVATE_BUCKET=
S3_PUBLIC_BUCKET=
S3_PUBLIC_URL=
RESEND_API_KEY=
EMAIL_FROM=
PAYMENT_PROVIDER=mock
PAYMENT_SECRET_KEY=
PAYMENT_WEBHOOK_SECRET=
```

```yaml
# docker-compose.yml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_USER: looksbay
      POSTGRES_PASSWORD: looksbay
      POSTGRES_DB: looksbay
    ports: ["5432:5432"]
    volumes: ["pgdata:/var/lib/postgresql/data"]
volumes:
  pgdata:
```

```bash
pnpm install
docker compose up -d
pnpm --filter @looksbay/db prisma migrate dev
pnpm --filter @looksbay/db prisma generate
pnpm --filter @looksbay/db seed   # admin, categories, sample templates, settings
pnpm dev                          # web :3000, api :4000
```

## 16. Testing and deployment

- Unit tests: price, coupon, commission, balance and state transitions.
- Integration tests (Supertest + test database): permissions for every role, webhook replay, double purchase, concurrent payout.
- End-to-end (Playwright): register, apply as seller, approve, publish, buy, download, refund.
- CI: install, lint, typecheck, test, build.
- Deploy: web on Vercel or a Node host; API on Railway, Render or a VPS with Docker; managed PostgreSQL. Run `prisma migrate deploy` on release.

## 17. Build phases and AI prompts

Start each prompt with: “Read `docs/SPEC.md` and `AGENTS.md`. Implement only the phase below. Show your plan first.”

| Phase | Prompt scope | Done when |
| --- | --- | --- |
| 1. Foundation | Monorepo, configs, Docker, env validation, Express and Next.js skeletons (sections 2, 3, 15) | `pnpm dev` runs both; `/health` is OK |
| 2. Database | Prisma schema and seed (section 7) | Migration and seed succeed |
| 3. Auth | Better Auth, roles, middleware, auth pages (section 4) | Role tests pass |
| 4. Seller onboarding | Application, admin approval, panel layouts | User becomes an approved seller |
| 5. Templates | Categories, CRUD, uploads, review queue | Draft reaches published |
| 6. Catalog | Public listing, detail, search, SEO | Filters work from the URL |
| 7. Commerce | Checkout, mock payment, webhook, license, download, transfer | Duplicate webhook creates one license |
| 8. Dashboards | Overviews, charts, all tables | Numbers match seeded data |
| 9. Money | Ledger, refunds, payouts, coupons | Concurrency tests pass |
| 10. Community | Reviews, wishlist, tickets, emails | End-to-end tests pass |
| 11. Launch | Security review, real payment adapter, redirects, deployment | Checklist in section 14 complete |

**Out of scope for v1:** multi-item cart, subscriptions, multiple currencies, real-time chat, automatic payouts, affiliate program, multiple languages.

## 18. Decisions to confirm before launch

- Commission (20%), hold period (14 days) and minimum payout ($50).
- Legal entity and payment provider.
- Refund policy, especially after a ZIP download or completed transfer.
- Whether third-party sellers open at launch or after Looksbay’s own templates.
- The exact transfer procedure for each hosted platform.
