# Security and privacy

## Layers

1. **Server**: every action and route resolves the user via `modules/auth/dal.ts` and the store via
   `is_store_member(store_id, role)`; inputs are validated with Zod.
2. **Database**: RLS on every table; column grants; writes for orders, payments and billing only through
   security-definer functions or the service role after validation.
3. **Financial integrity**: prices from the database, integer paise, immutable event rows, verified webhooks.

## Findings from the Stage 1 audit

| ID    | Where | Finding                                                              | Status                                                                                                                   |
| ----- | ----- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| M1–M6 | MVP   | RLS and storage policies not in the repo; buyer PII exposure unknown | Open: read-only check (`drafts/mvp-readonly-security-check.sql`) waiting on Roy, then fix with approval                  |
| M7    | MVP   | Edge Function `ai-generate-product` auth/rate limit unknown          | Open: waiting on its code                                                                                                |
| V1    | v2    | Store payments on Nukkad's Razorpay                                  | Fixed (Stage 3): checkout no longer creates links on Nukkad's keys; UPI direct to seller or COD, chosen in `place_order` |
| V2    | v2    | Webhook marks event duplicate before processing succeeds             | Fixed (Stage 3): `processed_at`; unprocessed repeats are processed again (`payments/service.ts`)                         |
| V3    | v2    | Webhook does not compare amount/order                                | Fixed (Stage 3): `apply_gateway_payment()` refuses `amount_mismatch` and records the error                               |
| V4    | v2    | No rate limit on `placeOrder`                                        | Fixed (Stage 3): Postgres counters per IP and per store (`rate_limit_hit()`); seller API writes per user                 |
| V5    | v2    | Sellers can set any status, incl. `paid`                             | Fixed (Stage 3): no direct status writes; `set_order_status()` state machine and audited `mark_order_paid()`             |
| V6    | v2    | Store hard delete                                                    | Fixed (Stage 3): hard delete revoked; owner-only `soft_delete_store()` (audited); products soft-delete via `deleted_at`  |
| V7    | v2    | Anonymous reads can include `owner_id`                               | Fixed (Stage 3): column grants give `anon` every store column except `owner_id`                                          |
| V8    | v2    | Thank-you page claims payment                                        | Fixed (Stage 3): copy says the order was sent; payment is confirmed by the seller or a verified webhook                  |
| V9    | v2    | `next` redirect check misses `/\`                                    | Fixed (Stage 3): `lib/safe-next.ts` allowlist used by login, the magic-link action and the callback                      |
| V10   | v2    | `place_order` overwrites customer name by phone                      | Fixed (Stage 3): an existing customer's name is kept; area and city only fill empty fields                               |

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
