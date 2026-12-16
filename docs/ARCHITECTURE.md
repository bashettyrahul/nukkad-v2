# Nukkad v2 — Architecture

This is the reference for how Nukkad is built and how new code must be written.
If a change needs to break a rule here, write an ADR in `docs/adr/` first.

Stage 2 (Dec 2026) decisions that change this document are in ADRs 0003–0010. Target-state documents:
`DATABASE_SCHEMA.md`, `ER_DIAGRAM.md`, `API_SPECIFICATION.md`, `SECURITY.md`, `SEO_STRATEGY.md`,
`MONETISATION.md`, `IMAGE_STORAGE.md`, `INFRASTRUCTURE.md`, `COST_ESTIMATION.md`, `DEPLOYMENT.md`.
Payments: store sales go to sellers, not through Nukkad's account (ADR 0004). Since Stage 3, checkout offers
UPI direct to the seller or cash on delivery; the Razorpay adapter only settles links created before that.
`/api/v1` route handlers live in `src/app/api/v1`, use `lib/api.ts` (envelope, errors, request ids) and
`modules/auth/dal.ts#requireApiAuth` (cookie or bearer token), and call the same `modules/*/service.ts` as Server Actions.

## 1. Shape of the system

```
 Buyer (WhatsApp link)          Seller (phone / laptop)
          │                              │
          ▼                              ▼
 ┌─────────────────────────────────────────────────────────┐
 │  Next.js 16 on Vercel  (App Router, React 19, TS)       │
 │                                                         │
 │  src/app        routes, layouts, route handlers (thin)  │
 │  src/modules    business logic, one folder per domain   │
 │  src/lib        framework-free utilities + DB clients   │
 │  src/proxy.ts   session refresh, optimistic redirects   │
 └───────┬───────────────────────┬──────────────┬──────────┘
         │ anon / user JWT (RLS) │ service role │ HTTPS
         ▼                       ▼              ▼
 ┌──────────────────────────────────────┐  ┌──────────────┐
 │ Supabase                              │  │ Razorpay     │──webhook──▶ /api/webhooks/razorpay
 │  Postgres (+ RLS, place_order fn)     │  │ (UPI links)  │
 │  Auth (email magic link)              │  └──────────────┘
 │  Storage (catalog bucket, transforms) │  ┌──────────────┐
 └──────────────────────────────────────┘  │ WhatsApp     │ wa.me now, Cloud API in phase 2
                                            │ Anthropic    │ AI listings
                                            └──────────────┘
```

**Style: modular monolith.** One deployable app, split internally into domain modules with
enforced boundaries. This is the fastest way for a small team to ship, and each module can
later be pulled into its own service without rewriting callers.

## 2. Tech stack

| Concern    | Choice                                                   | Notes                                                         |
| ---------- | -------------------------------------------------------- | ------------------------------------------------------------- |
| Framework  | Next.js 16 App Router, React 19, TypeScript strict       | Cache Components + Partial Prefetching on                     |
| Styling    | Tailwind CSS 4, tokens in `src/app/globals.css`          | No component library lock-in                                  |
| Database   | Supabase Postgres                                        | Migrations in `supabase/migrations`, never edited after merge |
| Auth       | Supabase Auth, email magic link                          | Phone OTP once an SMS provider is chosen                      |
| Validation | Zod 4 at every boundary                                  | Forms, actions, route handlers, env                           |
| Payments   | Razorpay Payment Links behind `PaymentProvider`          | Cashfree/PhonePe = new adapter                                |
| Messaging  | `wa.me` links (pure functions)                           | WhatsApp Cloud API adapter in phase 2                         |
| Tests      | Vitest (unit + DB security via PGlite), Playwright (e2e) | `npm run check` before every PR                               |
| Hosting    | Vercel (app), Supabase Cloud (Mumbai region)             | Preview deploy per PR                                         |

## 3. Layers and import rules

```
app  ──▶  modules  ──▶  lib
 │                       ▲
 └───────────────────────┘
```

| Layer                | May import                              | Must not import                               | Enforced by |
| -------------------- | --------------------------------------- | --------------------------------------------- | ----------- |
| `src/app/**`         | modules (public files), components, lib | `modules/*/internal/**`, `lib/supabase/admin` | ESLint      |
| `src/components/**`  | lib                                     | modules internals, service role               | ESLint      |
| `src/modules/<m>/**` | lib, other modules' public files        | `src/app/**`, other modules' `internal/`      | ESLint      |
| `src/lib/**`         | npm packages only                       | `app`, `modules`                              | ESLint      |

### Module layout

Every domain lives in `src/modules/<name>/` and uses only these file names:

| File          | Purpose                                                                   | Runs on |
| ------------- | ------------------------------------------------------------------------- | ------- |
| `schemas.ts`  | Zod schemas, constants, input types                                       | both    |
| `queries.ts`  | Read functions for Server Components (`import "server-only"`)             | server  |
| `actions.ts`  | Server Actions (`"use server"`), the only write entry points from the UI  | server  |
| `service.ts`  | Server-side logic shared by actions and route handlers                    | server  |
| `tags.ts`     | Cache tag helpers                                                         | both    |
| `components/` | UI owned by the module (client or server components)                      | both    |
| `internal/`   | Private implementation: DB calls with the service role, provider adapters | server  |
| `*.test.ts`   | Co-located unit tests                                                     | test    |

Current modules: `auth`, `stores`, `products`, `orders`, `payments`, `messaging`, `platform` (rate limits,
idempotency keys).
Planned: `ai` (listing generation), `media` (uploads), `analytics`, `admin`.

## 4. Data and security rules

1. **Three Supabase clients, three jobs** (`src/lib/supabase/`):
   - `public.ts`: anonymous, cookie-free. For public catalogue reads inside `'use cache'`.
   - `server.ts`: acts as the signed-in user; RLS applies. For dashboards and seller writes.
   - `admin.ts`: service role, bypasses RLS. Only inside `src/modules/**`, only after validation.
2. **The browser never writes orders, customers or payments.** Checkout calls a Server Action,
   which calls the `place_order()` Postgres function. Prices and totals come from the database.
3. **RLS on every table**, tested in `supabase/tests/rls.test.ts`. A new table without RLS
   policies and tests does not get merged.
4. **Column grants** limit what users can change: sellers can update only `orders.status`,
   and cannot change `stores.owner_id`.
5. **Money is integer paise** (`price_paise`, `total_paise`). Use `lib/money.ts` to parse and format.
6. **Phones are E.164** (`+919876543210`). Use `lib/phone.ts`.
7. **Images are stored as paths** (`{store_id}/{uuid}.webp`), never full URLs. `lib/storage.ts` builds URLs.
8. **Identity comes from `modules/auth/dal.ts`**, never from client input. `proxy.ts` only does
   optimistic redirects; real checks happen in the DAL and RLS.
9. **Webhooks are verified and idempotent**: HMAC check on the raw body, then a unique
   `(provider, event_id)` row in `payment_events`.
10. **Buyer personal data (DPDP Act)**: stored per store, visible only to that store's owner and
    platform admins, never logged. A data-export and delete flow is on the roadmap.

## 5. Rendering and caching (Next.js 16)

- **Public pages** (`/[handle]`, `/[handle]/p/[slug]`) are ISR pages: `generateStaticParams` prerenders the
  showcase stores, and every other store or product page is stored as a static page after its first visit.
  Catalogue data comes from `'use cache'` functions tagged `store:<handle>` with `cacheLife('hours')`.
  Without `generateStaticParams` these routes render on every request and, on serverless, the in-memory
  `'use cache'` rarely hits, so each view would query Postgres. Keep it.
- **Public lookups validate the handle first** (`isStoreHandle`): junk URLs cost no query and no cache entry.
- **Every seller write** calls `updateTag(storeTag(handle))`, so buyers see changes immediately.
- **Anything reading cookies** (session, dashboard) sits inside `<Suspense>`. Reading cookies
  outside a boundary is a build error with Cache Components.
- **Never await `params` or the session at the top of a layout**; pass the promise down into a
  component inside `<Suspense>`.
- Middleware is called **`proxy.ts`** in Next.js 16.

## 6. Conventions

- Server Actions return `ActionResult<T>` (`lib/result.ts`), never throw for expected errors.
- Forms use `useActionState`; field errors come from Zod (`z.flattenError` or `issuesToFieldErrors`).
- Database errors raised by Postgres functions use stable codes (`store_paused`, `out_of_stock`)
  mapped to messages in the module's `schemas.ts`.
- Environment variables are read only through `lib/env.ts`.
- Database changes: `npm run db:new <name>`, write SQL, add RLS tests, `npm run db:reset`,
  `npm run db:types`. Never edit a merged migration; add a new one.
- Branching: short-lived feature branches → PR → CI green → squash merge to `main`.
  `main` auto-deploys to production; every PR gets a Vercel preview with a staging Supabase project.

## 7. Scaling path

| Trigger                                    | Change                                                                         | Where it plugs in             |
| ------------------------------------------ | ------------------------------------------------------------------------------ | ----------------------------- |
| Checkout abuse or spam                     | Per-IP rate limit (Upstash Redis)                                              | `orders/actions.ts`           |
| Need automatic order messages              | WhatsApp Cloud API `Messenger` adapter                                         | `modules/messaging`           |
| Slow side effects in requests              | `domain_events` outbox table + queue worker (Inngest / Supabase Queues)        | `modules/*/service.ts`        |
| Read load on Postgres                      | Supabase read replica; public reads already cached at the edge                 | `lib/supabase/public.ts`      |
| Dashboard reads dominate Postgres load     | `'use cache: remote'` (shared cache handler) for per-store dashboard queries   | `modules/*/queries.ts`        |
| Discovery and search                       | Postgres full-text first, then Typesense/Meilisearch                           | new `search` module           |
| Native seller app                          | React Native + Expo app calling `/api/v1` (ADR 0005, seller-only per ADR 0010) | reuses `modules/*/service.ts` |
| A module needs its own scaling             | Extract it behind its existing public functions                                | module boundary               |
| Multiple stores per seller, staff accounts | `store_members` table; RLS switches from `owner_id` to membership (Stage 3)    | `is_store_member()`           |
