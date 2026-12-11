# Security and privacy

## Layers

1. **Server**: every action and route resolves the user via `modules/auth/dal.ts` and the store via
   `is_store_member(store_id, role)`; inputs are validated with Zod.
2. **Database**: RLS on every table; column grants; writes for orders, payments and billing only through
   security-definer functions or the service role after validation.
3. **Financial integrity**: prices from the database, integer paise, immutable event rows, verified webhooks.

## Open findings from the Stage 1 audit

| ID    | Where | Finding                                                              | Plan                                                                                     |
| ----- | ----- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| M1–M6 | MVP   | RLS and storage policies not in the repo; buyer PII exposure unknown | Read-only check (`drafts/mvp-readonly-security-check.sql`), then fix with Roy's approval |
| M7    | MVP   | Edge Function `ai-generate-product` auth/rate limit unknown          | Review its code                                                                          |
| V1    | v2    | Store payments on Nukkad's Razorpay                                  | ADR 0004                                                                                 |
| V2    | v2    | Webhook marks event duplicate before processing succeeds             | `processed_at` (draft 02), handler change in Stage 3                                     |
| V3    | v2    | Webhook does not compare amount/order                                | Stage 3                                                                                  |
| V4    | v2    | No rate limit on `placeOrder`                                        | Stage 3                                                                                  |
| V5    | v2    | Sellers can set any status, incl. `paid`                             | `set_order_status()`, `mark_order_paid()` (draft 02)                                     |
| V6    | v2    | Store hard delete                                                    | Soft delete (draft 01)                                                                   |
| V7    | v2    | Anonymous reads can include `owner_id`                               | `public_stores` view (draft 01)                                                          |
| V8    | v2    | Thank-you page claims payment                                        | Copy change, Stage 3                                                                     |
| V9    | v2    | `next` redirect check misses `/\`                                    | Allowlist paths, Stage 3                                                                 |
| V10   | v2    | `place_order` overwrites customer name by phone                      | Only fill empty fields, Stage 3                                                          |

## Standing controls

| Area          | Control                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------- |
| Rate limiting | Checkout, OTP, AI, uploads, public API; Postgres counters first                                   |
| Uploads       | Signed URLs after plan checks; byte sniffing; EXIF/GPS strip; size limits                         |
| Webhooks      | HMAC on raw body; separate secrets per flow; idempotent with `processed_at`; amount checks        |
| Secrets       | Only in Vercel/Supabase dashboards; `.env.example` complete; service role server-only (ESLint)    |
| Logging       | No phone numbers, addresses or tokens in logs; Sentry data scrubbing                              |
| Audit         | `audit_logs` for role changes, payments marked, plan changes, exports, deletions, admin actions   |
| Admin         | `user_roles` (not emails); MFA for staff accounts                                                 |
| Headers       | CSP, HSTS, `frame-ancestors 'none'` on dashboard                                                  |
| Dependencies  | Dependabot/Renovate; `npm audit` in CI (non-blocking at first)                                    |
| Backups       | Supabase daily backups; weekly `pg_dump` to Nukkad-owned private storage; quarterly restore drill |

## Privacy (Digital Personal Data Protection Act)

- Buyer data is held per store; visible to that store's members and Nukkad support only.
- Checkout shows what is collected and why; WhatsApp updates and marketing need separate opt-in
  (`customers.whatsapp_opt_in_at`, `marketing_opt_in_at`); every marketing message carries an opt-out.
- Export: sellers can export their customers (audited). Buyers can request their data per store by phone.
- Deletion: seller account deletion removes personal fields and soft-deletes stores; financial records kept
  as long as law requires. Buyer erasure clears name/phone/address on their customer rows.
- Privacy policy, seller terms and the exact obligations and timelines under the DPDP Rules need legal
  review before the public v2 launch.
