# Database schema

Status key: **live** = in `supabase/migrations` and tested; **draft** = SQL in
`docs/drafts/stage3-migrations/`, not applied; **planned** = described here, no SQL yet.

Principles (unchanged from `ARCHITECTURE.md` §4): every store-owned row has `store_id`; RLS on every table
with a PGlite test; money is `integer` paise with `>= 0` checks; phones are E.164; images are paths;
financial rows are insert-only for app roles; order, payment and billing changes happen in Postgres functions.

Membership replaces ownership: `owns_store(store_id)` becomes `is_store_member(store_id, min_role)` where
`min_role` is `staff` < `manager` < `owner`. `stores.owner_id` stays as the billing owner.

## Tables

| Table                                                          | Status            | Purpose                                               | Key columns / constraints                                                                       |
| -------------------------------------------------------------- | ----------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `profiles`                                                     | live              | 1:1 with `auth.users`                                 | `full_name`, `phone_e164`, `avatar_path`                                                        |
| `user_roles`                                                   | live              | Platform staff (`admin`, `support`)                   | PK `(user_id, role)`; written by service role only                                              |
| `stores`                                                       | live              | Store                                                 | `handle` unique; `deleted_at`, `published_at`, `seo_title`, `seo_description`, `is_indexable`   |
| `store_members`                                                | live              | Who may manage a store                                | PK `(store_id, user_id)`, `role store_role` (owner/manager/staff); owner row created by trigger |
| `store_settings`                                               | live              | 1:1 store payment preferences                         | `upi_vpa`, `accepts_upi`, `accepts_cod` (no row = COD only); order options later                |
| `store_locations`                                              | planned (Stage 4) | Address and hours                                     | `store_id`, address parts, `lat`, `lng`, `hours jsonb`                                          |
| `business_categories`                                          | planned (Stage 4) | Controlled list replacing free-text `stores.category` | `key` unique, `label`, `schema_org_type`                                                        |
| `handle_redirects`                                             | live              | Old handle → store                                    | `old_handle` PK, `store_id`                                                                     |
| `products`                                                     | live              | Catalogue item                                        | `deleted_at` (soft delete); reserved-word slugs planned                                         |
| `product_categories`                                           | planned (Stage 4) | Seller-defined sections                               | `store_id`, `name`, `slug`, `position`                                                          |
| `product_category_links`                                       | planned (Stage 4) | n–n product ↔ category                                | PK `(product_id, category_id)`                                                                  |
| `product_variants`                                             | planned (Stage 4) | Size/weight options                                   | `product_id`, `name`, `price_paise`, `stock`                                                    |
| `inventory_movements`                                          | planned (Stage 4) | Append-only stock log                                 | `product_id`, `variant_id`, `delta`, `reason`, `order_id`                                       |
| `media_assets`                                                 | draft             | One uploaded original                                 | `store_id`, `sha256`, `bytes`, `status`, unique `(store_id, sha256)`                            |
| `media_variants`                                               | draft             | Generated sizes                                       | `asset_id`, `size`, `path`, `bytes`                                                             |
| `product_images`                                               | planned (Stage 4) | Ordered product ↔ asset                               | replaces `products.image_paths`                                                                 |
| `customers`                                                    | live              | Per-store buyer                                       | `whatsapp_opt_in_at`, `marketing_opt_in_at`, `deleted_at`                                       |
| `customer_addresses`                                           | planned (Stage 4) | Saved addresses                                       | `customer_id`, address parts                                                                    |
| `orders`                                                       | live              | Order                                                 | `payment_method`, `payment_status`; transitions via `set_order_status()`                        |
| `order_items`                                                  | live              | Line with price snapshot                              | generated `line_total_paise`                                                                    |
| `order_status_history`                                         | live              | Every status change                                   | `order_id`, `from_status`, `to_status`, `actor_id`, `note`                                      |
| `payments`                                                     | live              | Flow A gateway payments                               | unique `(provider, provider_ref)`                                                               |
| `payment_events`                                               | live              | Raw webhook events                                    | `processed_at`, `error`                                                                         |
| `refunds`                                                      | planned (Stage 6) | Flow A refunds                                        | insert-only                                                                                     |
| `plans`, `plan_prices`, `features`, `plan_features`, `add_ons` | draft             | Monetisation catalogue (flow B)                       | prices in paise per interval; `is_active`                                                       |
| `store_subscriptions`                                          | draft             | One per store                                         | `plan_id`, `status`, `current_period_end`, `grace_until`                                        |
| `subscription_events`                                          | draft             | Raw billing webhooks                                  | unique `(provider, event_id)`                                                                   |
| `invoices`                                                     | planned (Stage 6) | Nukkad invoices                                       | insert-only; GST-inclusive prices (D8); GST component shown once registered                     |
| `usage_counters`                                               | draft             | Metered usage                                         | PK `(store_id, feature_key, period)`                                                            |
| `promotions`, `store_coupons`, `reviews`, `campaigns`          | planned (Stage 7) | Marketing                                             | not created before Stage 7                                                                      |
| `audit_logs`                                                   | live              | Sensitive actions                                     | insert via `audit()` only; readable by admins and the store's owner for its rows                |
| `notifications`                                                | planned (Stage 4) | In-app/push notices                                   | `user_id`, `store_id`, `kind`, `read_at`                                                        |
| `push_devices`                                                 | planned (Stage 8) | Expo push tokens                                      | `user_id`, `token` unique                                                                       |
| `platform_settings`                                            | live              | Admin-editable config                                 | `key` PK, `value jsonb`                                                                         |
| `support_tickets`                                              | planned (Stage 6) | Seller support                                        | `store_id`, `status`                                                                            |
| `domain_events`                                                | live              | Outbox for background jobs                            | `kind`, `payload`, `processed_at` (no worker yet)                                               |
| `rate_limits`                                                  | live              | Fixed-window counters                                 | PK `(key, window_start)`; keys are SHA-256 hashes; service role only                            |
| `idempotency_keys`                                             | live              | `Idempotency-Key` replay store                        | PK `(scope, key)`, `request_hash`, `response`; 24 hours; service role only                      |

Not created on purpose: separate `users` (use `auth.users` + `profiles`), `roles`/`permissions`
(three store roles and two platform roles cover the product), and a second `subscriptions` table
(a store subscribes; `store_subscriptions` is the one table).

## Order status machine

| From        | Allowed to               | Who          |
| ----------- | ------------------------ | ------------ |
| `pending`   | `confirmed`, `cancelled` | store member |
| `confirmed` | `fulfilled`, `cancelled` | store member |
| `fulfilled` | —                        | —            |
| `cancelled` | —                        | —            |

Payment state is separate (`payment_status`: `unpaid`, `pending`, `paid`, `refunded`). `paid` is set by a
verified gateway event, or by a store member for `upi_direct`, `cod` and `manual` with an audit row.
Cancelling releases tracked stock.

## Migration of MVP data

See `docs/adr/0003-build-on-v2-and-migrate-mvp.md`. Field mapping is in the Stage 1 audit (section 3) and
becomes `scripts/migrate-mvp/` in Stage 5 once the MVP's real schema is confirmed.
