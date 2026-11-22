# ADR 0002: Orders are created on the server; money is integer paise

- Status: accepted
- Date: 2026-11-22

## Context

In v1 the browser inserted orders with `product_price` as text, so anyone could write any
price, and revenue was calculated with `parseFloat` in the browser.

## Decision

- The browser sends only product ids, quantities and buyer details.
- A Server Action validates input with Zod, then calls `place_order()` (security definer,
  executable by the service role only). It locks product rows, checks stock and visibility,
  snapshots prices into `order_items`, upserts the customer and creates the order in one transaction.
- All amounts are `integer` paise. `total_paise` and `line_total_paise` are generated columns.

## Consequences

- Prices cannot be tampered with, and totals are always consistent.
- Every new money column must be `integer ..._paise` with a `>= 0` check.
