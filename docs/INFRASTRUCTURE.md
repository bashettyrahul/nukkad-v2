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
