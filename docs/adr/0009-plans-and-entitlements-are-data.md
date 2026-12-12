# ADR 0009: Plans, prices and limits are data; entitlements are checked on the server

- Status: accepted
- Date: 2026-12-11

## Decision

- `plans`, `plan_prices`, `features`, `plan_features` and `add_ons` are rows edited by platform admins.
  No price or limit appears in application code.
- The Free plan is a row; every store has exactly one `store_subscriptions` row.
- `entitlements.check(storeId, featureKey, increment)` is the only way to consume a limit. For racing
  counts (products, members) the check runs in the same transaction as the insert.
- Usage is tracked in `usage_counters (store_id, feature_key, period)`.
- Downgrades never delete data: items above the new limit are hidden, and the seller chooses which to keep.

## Consequences

- UI reads the same function to show limits; hiding a button is never the enforcement.
- Initial proposed prices (₹0 / ₹199 / ₹499 / ₹999 per month) are seed data, not code.
- Prices are GST-inclusive (decided by Roy, 11 Dec 2026). Each price row stores `tax_inclusive` and
  `gst_rate_bp`, so the treatment can change without code. Invoices show the GST component once Nukkad is
  GST-registered; ₹199 inclusive leaves about ₹169 before payment fees.
