# ADR 0004: Store payments go directly to sellers; Nukkad collects only its own subscriptions

- Status: accepted
- Date: 2026-12-11
- Deciders: Roy
- Supersedes: the Razorpay Payment Links flow on Nukkad's account in `modules/payments` (commit e667738)

## Context

The first v2 payment flow creates Razorpay Payment Links on Nukkad's own Razorpay account, so a buyer's
money for a store order lands with Nukkad. That mixes two financial flows the product must keep apart:

- **Flow A**: money a store collects from its customers.
- **Flow B**: subscription revenue Nukkad collects from stores.

Holding flow A money would make Nukkad responsible for settling it to sellers and for refunds, and likely
requires a payment-aggregator arrangement. Razorpay Route (split payments) lists eligibility above ₹40 lakh
turnover (https://razorpay.com/docs/payments/route.md).

## Decision

Flow A, in this order, each behind `PaymentProvider`:

1. **UPI direct to seller**: the seller saves a UPI ID; checkout shows a `upi://pay` intent and QR with the
   amount and order code. The seller confirms receipt; Nukkad never marks it paid on its own.
2. **Cash on delivery** and **manual confirmation**.
3. **Seller-owned gateway account** (later): payment links created on the seller's own Razorpay/Cashfree
   account, verified by webhook. How sellers connect accounts needs confirming with the provider.

Flow B: Razorpay Subscriptions on Nukkad's account, in the `billing` module, with its own tables
(`store_subscriptions`, `subscription_events`, `invoices`) and its own webhook secret.

Rules for any gateway payment: success only from a verified webhook or server-side fetch, never from a
redirect; amount and order id are checked; event rows are immutable with `processed_at`; a daily job
reconciles gateway payments with orders.

## Consequences

- No gateway fee on direct UPI; sellers confirm payments themselves, as they do today on WhatsApp.
- The existing Razorpay adapter is kept (it becomes the seller-owned-account adapter) but is not wired to
  Nukkad's keys for store orders.
- `orders.payment_method` and a payment state machine are added in Stage 3/4.
