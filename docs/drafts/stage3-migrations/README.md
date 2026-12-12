# Migration drafts (NOT applied)

These files are proposals for review. They are deliberately outside `supabase/migrations/`, so
`supabase db reset`, CI and production never run them. When their stage starts, each one is copied into
`supabase/migrations/` with a real timestamp, gets RLS tests in `supabase/tests/`, and goes through review.

Applied in Stage 3 (and removed from this folder):

- `01_members_soft_delete_audit.sql` → `supabase/migrations/20261212000100_members_soft_delete_audit.sql`
  (owner_id hidden from anonymous reads with column grants instead of a `public_stores` view; adds
  `soft_delete_store()`, `set_store_member_role()`, `remove_store_member()`).
- `02_orders_payments.sql` → `supabase/migrations/20261212000200_orders_payments_rate_limits.sql`
  (also `place_order` v2, `apply_gateway_payment()`, `rate_limits`, `idempotency_keys`; the draft's UPI
  regex used `{2,256}`, which Postgres rejects, and is fixed).

Still drafts: `03_billing.sql` (Stage 6) and `04_media.sql` (Stage 4).

| File             | Adds                                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `03_billing.sql` | plans, prices, features, limits, add-ons, `store_subscriptions`, `subscription_events`, `usage_counters`, `entitlement_limit()` |
| `04_media.sql`   | `media_assets`, `media_variants`, `originals` bucket                                                                            |
| `seed_plans.sql` | proposed plans as data (prices editable by admins)                                                                              |

They were checked by applying the live migrations, then these drafts, in PGlite (the same embedded
Postgres the RLS tests use).
