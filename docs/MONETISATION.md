# Monetisation

Freemium SaaS. The Free plan always exists. Prices and limits are data (ADR 0009); proposed starting prices,
GST-inclusive (decided 11 Dec 2026): Free ₹0, Starter ₹199, Growth ₹499, Business ₹999 per month. Annual
prices to be set by admins.

## Two financial flows (ADR 0004)

|               | Flow A: store sales                                           | Flow B: Nukkad subscriptions                             |
| ------------- | ------------------------------------------------------------- | -------------------------------------------------------- |
| Payer → payee | Buyer → seller                                                | Seller → Nukkad                                          |
| Methods       | UPI direct to seller, COD, manual; seller-owned gateway later | Razorpay Subscriptions (UPI Autopay, cards, e-mandate)   |
| Tables        | `orders`, `payments`, `payment_events`, `refunds`             | `store_subscriptions`, `subscription_events`, `invoices` |
| Webhook       | `/api/v1/webhooks/razorpay/store` (seller accounts)           | `/api/v1/webhooks/razorpay/billing`                      |
| Module        | `payments`                                                    | `billing`                                                |

## Entitlements

Draft features: `products.max`, `storage.bytes`, `members.max`, `ai.credits` (monthly), `analytics.advanced`,
`seo.advanced`, `branding.remove`, `custom_domain`. Placeholder limits are in
`drafts/stage3-migrations/seed_plans.sql` for discussion. Every consuming write calls
`entitlements.check(storeId, featureKey, increment)`; racing counts are checked in the insert's transaction.

## Lifecycle

| Event             | Behaviour                                                                                           |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| Upgrade           | Checkout → `subscription.activated` webhook switches the plan (never the redirect)                  |
| Downgrade         | Scheduled for period end; over-limit items hidden, not deleted; seller picks what stays visible     |
| Payment failing   | `subscription.pending` → `past_due` with grace (`platform_settings.billing.grace_days`, proposed 7) |
| Retries exhausted | `subscription.halted` → default plan limits apply                                                   |
| Cancel            | At period end; data kept                                                                            |
| Refund            | Admin action; new invoice/credit row; audited                                                       |

Razorpay Subscriptions lists a 0.5% add-on fee per subscription payment (limited-time; normally 0.9%) on
top of the standard 2% + GST platform fee (https://razorpay.com/subscriptions/, https://razorpay.com/pricing).

## Admin

Plans, prices (monthly/annual), features, limits, add-ons and promotional coupons are managed in
`/admin/plans`; every change is audited. Deactivating a plan hides it from new sign-ups; existing
subscribers keep it until they change.
