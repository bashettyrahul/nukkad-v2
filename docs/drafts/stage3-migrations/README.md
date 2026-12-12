# Stage 3 migration drafts (NOT applied)

These files are proposals for review. They are deliberately outside `supabase/migrations/`, so
`supabase db reset`, CI and production never run them. In Stage 3 each one is copied into
`supabase/migrations/` with a real timestamp, gets RLS tests in `supabase/tests/`, and goes through review.

| File                               | Adds                                                                                                                                                       |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `01_members_soft_delete_audit.sql` | `store_members`, `is_store_member()`, soft delete, SEO columns, `handle_redirects`, `audit_logs`, `platform_settings`, `domain_events`                     |
| `02_orders_payments.sql`           | `store_settings` (UPI ID, COD), payment method/status on orders, `order_status_history`, `set_order_status()`, `mark_order_paid()`, webhook `processed_at` |
| `03_billing.sql`                   | plans, prices, features, limits, add-ons, `store_subscriptions`, `subscription_events`, `usage_counters`, `entitlement_limit()`                            |
| `04_media.sql`                     | `media_assets`, `media_variants`, `originals` bucket                                                                                                       |
| `seed_plans.sql`                   | proposed plans as data (prices editable by admins)                                                                                                         |

They were checked by applying the live migrations, then these drafts, in PGlite (the same embedded
Postgres the RLS tests use).
