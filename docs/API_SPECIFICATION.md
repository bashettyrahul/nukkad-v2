# API specification (`/api/v1`)

Status: **design** (Stage 2). Today the app has Server Actions and one webhook route
(`/api/webhooks/razorpay`); `/api/v1` is built in Stage 3 onward and frozen in Stage 8 for the mobile app.
Request and response shapes are Zod schemas in `src/lib/contracts/v1.ts` (moves to `packages/contracts` when
the repo becomes a monorepo). Stage 3 built the skeleton and the endpoints marked **built** below.

## Principles

- One service layer: Server Actions (web forms) and Route Handlers (`/api/v1`) both call `modules/*/service.ts`.
- Auth: web uses Supabase session cookies; mobile and integrations send `Authorization: Bearer <access token>`.
  The handler resolves the user through `modules/auth/dal.ts`. User id, store membership, prices and totals
  are never read from the request body.
- Store-scoped routes are `/api/v1/stores/{storeId}/...`; the handler checks `is_store_member(storeId, role)`.
- Responses: `200/201 { "data": ... }`; errors `{ "error": { "code", "message", "fields"? } }` with stable
  codes (`unauthenticated`, `forbidden`, `not_found`, `validation_failed`, `limit_reached`,
  `invalid_transition`, `rate_limited`, `conflict`, `internal`).
- Idempotency: `Idempotency-Key` header required on `POST /public/orders`, payment and subscription calls;
  results kept 24 hours.
- Pagination: `?cursor=<opaque>&limit=<1..100>`; responses include `nextCursor`.
- Money is integer paise in every payload; phones are E.164; images are returned as URLs built from paths.
- Rate limits (per IP for public, per user for seller routes): checkout, auth/OTP, AI, uploads are strictest.
- Versioning: breaking changes go to `/api/v2`; `/api/v1` is kept until mobile users have upgraded.

## Endpoints

| Method           | Path                                                  | Auth             | Purpose                                                                            |
| ---------------- | ----------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------- |
| GET              | `/api/v1/me`                                          | seller           | Profile and stores with role (**built**)                                           |
| PATCH            | `/api/v1/me`                                          | seller           | Update profile                                                                     |
| DELETE           | `/api/v1/me`                                          | seller           | Request account deletion (DPDP)                                                    |
| POST             | `/api/v1/stores`                                      | seller           | Create store (entitlement-free; one free plan per store)                           |
| GET/PATCH        | `/api/v1/stores/{storeId}`                            | member / manager | Read / edit store                                                                  |
| GET/PUT          | `/api/v1/stores/{storeId}/settings`                   | manager          | UPI ID, COD, order options (**built**)                                             |
| GET              | `/api/v1/stores/handle-available?handle=`             | seller           | Handle check                                                                       |
| GET/POST         | `/api/v1/stores/{storeId}/members`                    | owner            | List (**built**) / invite (Stage 4)                                                |
| PATCH/DELETE     | `/api/v1/stores/{storeId}/members/{userId}`           | owner            | Change role / remove (**built**)                                                   |
| GET/POST         | `/api/v1/stores/{storeId}/products`                   | member           | List / create (checks `products.max`)                                              |
| GET/PATCH/DELETE | `/api/v1/stores/{storeId}/products/{productId}`       | member           | Read / edit / soft delete                                                          |
| POST             | `/api/v1/stores/{storeId}/products/reorder`           | member           | Positions                                                                          |
| POST             | `/api/v1/stores/{storeId}/inventory/adjust`           | member           | Stock movement                                                                     |
| GET              | `/api/v1/stores/{storeId}/orders`                     | member           | List with filters (status, date)                                                   |
| GET              | `/api/v1/stores/{storeId}/orders/{orderId}`           | member           | Detail with items and history                                                      |
| POST             | `/api/v1/stores/{storeId}/orders/{orderId}/status`    | member           | `set_order_status()` (**built**)                                                   |
| POST             | `/api/v1/stores/{storeId}/orders/{orderId}/mark-paid` | member           | `mark_order_paid()` (not gateway) (**built**)                                      |
| GET              | `/api/v1/stores/{storeId}/customers`                  | member           | List                                                                               |
| GET              | `/api/v1/stores/{storeId}/customers/export`           | owner            | CSV export (audited)                                                               |
| POST             | `/api/v1/media/uploads`                               | member           | Signed upload URL after plan checks                                                |
| POST             | `/api/v1/media/uploads/{assetId}/finalize`            | member           | Queue processing                                                                   |
| DELETE           | `/api/v1/media/{assetId}`                             | member           | Orphan an asset                                                                    |
| POST             | `/api/v1/ai/listings`                                 | member           | Photo/voice → draft listing (consumes `ai.credits`)                                |
| GET              | `/api/v1/stores/{storeId}/analytics`                  | member           | Stats (advanced fields need `analytics.advanced`)                                  |
| GET              | `/api/v1/plans`                                       | anyone           | Active plans, prices, features                                                     |
| GET              | `/api/v1/stores/{storeId}/subscription`               | member           | Current plan, usage, limits                                                        |
| POST             | `/api/v1/stores/{storeId}/subscription/checkout`      | owner            | Start Razorpay Subscription                                                        |
| POST             | `/api/v1/stores/{storeId}/subscription/change`        | owner            | Upgrade now / downgrade at period end                                              |
| POST             | `/api/v1/stores/{storeId}/subscription/cancel`        | owner            | Cancel at period end                                                               |
| GET              | `/api/v1/stores/{storeId}/invoices`                   | owner            | Invoice history                                                                    |
| GET              | `/api/v1/public/stores/{handle}`                      | anyone           | Store + catalogue (cached)                                                         |
| GET              | `/api/v1/public/stores/{handle}/products/{slug}`      | anyone           | Product (cached)                                                                   |
| POST             | `/api/v1/public/orders`                               | anyone           | Place order, rate limited, idempotent (**built**)                                  |
| POST             | `/api/v1/devices`                                     | seller           | Register Expo push token (Stage 8)                                                 |
| POST             | `/api/v1/webhooks/razorpay/store`                     | provider         | Flow A (**built**, alias of `/api/webhooks/razorpay`); seller-owned accounts later |
| POST             | `/api/v1/webhooks/razorpay/billing`                   | provider         | Flow B, Nukkad subscriptions                                                       |
| POST             | `/api/v1/webhooks/whatsapp`                           | provider         | Cloud API (Stage 7)                                                                |
| *                | `/api/v1/admin/*`                                     | platform admin   | Stores, users, plans, features, settings, audit, support                           |

The existing `/api/webhooks/razorpay` stays as an alias until its Razorpay dashboard setting is changed.

## Webhook handling (all providers)

1. Read the raw body; verify the HMAC signature in constant time; reject with 401 otherwise.
2. Insert the event with `unique (provider, event_id)`. If it already exists **and** `processed_at` is set,
   return 200. If it exists but was not processed, process it again.
3. Process inside a transaction; check amount and reference against our record; set `processed_at`.
4. On failure, store `error` and return 500 so the provider retries.
