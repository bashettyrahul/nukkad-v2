# Deployment

## Environment variables

| Variable                                              | Where           | Required | Purpose                                                    |
| ----------------------------------------------------- | --------------- | -------- | ---------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                                | client + server | yes      | Canonical origin (`https://thenukkad.store` in production) |
| `NEXT_PUBLIC_SUPABASE_URL`                            | client + server | yes      | Supabase project URL                                       |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`                       | client + server | yes      | Public anon key (RLS applies)                              |
| `SUPABASE_SERVICE_ROLE_KEY`                           | server only     | yes      | Service role; only inside `src/modules`                    |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`              | server only     | Stage 6  | Nukkad's account, subscriptions only (ADR 0004)            |
| `RAZORPAY_BILLING_WEBHOOK_SECRET`                     | server only     | Stage 6  | Flow B webhook (renames today's `RAZORPAY_WEBHOOK_SECRET`) |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`                | server only     | Stage 7  | AI listings                                                |
| `RESEND_API_KEY`, `EMAIL_FROM`                        | server only     | Stage 4  | Transactional email                                        |
| `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`                | server / client | Stage 3  | Errors                                                     |
| `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | client          | Stage 4  | Analytics                                                  |
| `CRON_SECRET`                                         | server only     | Stage 4  | Protects job endpoints                                     |

`.env.example` is updated in each stage that adds a variable. `lib/env.ts` validates all of them.

## Local development

See `README.md` (Node 22, Docker, `npm run db:start`, `npm run db:reset`, `npm run dev`). `npm run check`
before every PR.

## Release flow

1. Feature branch → PR → CI (format, typecheck, lint, unit + RLS tests, build) → Vercel preview on staging.
2. Migrations: applied to staging by CI; to production by a manually approved job (`supabase db push`)
   **before** the app deploy that needs them. Migrations must be backward compatible with the running app
   (expand → migrate → contract).
3. Squash-merge to `main` → Vercel production deploy.
4. Rollback: Vercel instant rollback for the app; database changes roll forward with a new migration.

## MVP cutover (end of Stage 5)

Dry run on staging with reconciliation → announced MVP write freeze → final import → DNS to Vercel with
redirects → MVP project read-only for 90 days. Each step needs Roy's go-ahead.

## Backup and recovery

See `INFRASTRUCTURE.md`. Restore drill log:

| Date | Backup | Time to restore | Notes                  |
| ---- | ------ | --------------- | ---------------------- |
| —    | —      | —               | First drill in Stage 3 |
