# Infrastructure

| Concern                 | Choice                                       | Plan / notes                                                  |
| ----------------------- | -------------------------------------------- | ------------------------------------------------------------- |
| Web hosting             | Vercel                                       | Pro once commercial (Hobby is for non-commercial use)         |
| Database, Auth, Storage | Supabase                                     | Pro, Mumbai region (`ap-south-1`)                             |
| CDN                     | Supabase CDN for images, Vercel for pages    | R2 for images later (ADR 0008)                                |
| Jobs                    | Supabase Queues (pgmq) + Cron                | Inngest only if workflows outgrow it                          |
| Errors                  | Sentry                                       | Developer (free) → Team                                       |
| Product analytics       | PostHog                                      | Seller dashboard events; storefront views counted in Postgres |
| Email                   | Resend                                       | Free → Pro                                                    |
| Payments                | Razorpay                                     | Subscriptions for Nukkad; seller-owned accounts later         |
| Messaging               | `wa.me` links; WhatsApp Cloud API in Stage 7 |                                                               |

## Capacity (target: 100,000 requests per minute)

100,000 requests a minute is about 1,700 a second. Nearly all of it is buyers opening store and product
links, which are cached pages, so that load never reaches Postgres.

| Layer          | What handles the load                                                                |
| -------------- | ------------------------------------------------------------------------------------ |
| Load balancing | Vercel's edge network routes and spreads requests; functions scale out automatically |
| Store pages    | ISR + CDN (`s-maxage=3600, stale-while-revalidate`); seller edits invalidate by tag  |
| Postgres       | Reached by checkout, dashboards and the API only; PostgREST pools connections (HTTP) |
| Abuse          | Per-IP and per-store checkout limits, per-user API write limits (`modules/platform`) |
| Table growth   | `purge_expired_platform_rows()` every 15 minutes via `pg_cron`                       |

Measured on a laptop (Dec 2026, `next start`, one Node process, local Supabase): 20,000 store and product
page requests at 200 concurrent finished at about 2,000 per second (p99 127 ms) with zero Postgres reads.
In production most of these are served by the CDN without reaching a function.

**Sharding is not needed at this scale.** One Supabase Postgres handles thousands of simple writes a second;
checkout is a single `place_order()` call. Revisit only if writes, not reads, outgrow the largest compute
size: first a read replica for dashboards, then splitting by `store_id` (every table already carries it).

## Environments

|            | Local                         | Staging               | Production                       |
| ---------- | ----------------------------- | --------------------- | -------------------------------- |
| Web        | `next dev`                    | Vercel preview per PR | Vercel production                |
| Supabase   | CLI (Docker); PGlite in tests | Separate project      | Separate project                 |
| Data       | `seed.sql`                    | Seed + synthetic      | Real                             |
| Migrations | `db reset`                    | Applied by CI         | Applied by a manual-approval job |

## Cost controls

- Vercel spend management and Supabase spend cap on from day one.
- Nightly job writes usage (storage bytes, estimated egress, AI calls, emails) to platform metrics and alerts
  when thresholds in `platform_settings` are crossed.
- See `COST_ESTIMATION.md`.

## Backups and recovery

- Supabase daily backups (Pro). Point-in-time recovery is an add-on; price to be checked before enabling.
- Weekly `pg_dump` (schema + data) to a private bucket owned by Nukkad, kept 8 weeks.
- Quarterly restore drill into a scratch project; record time to restore in `DEPLOYMENT.md`.
