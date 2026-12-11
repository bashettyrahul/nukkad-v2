# ADR 0010: The mobile app is for sellers; buyers use the web

- Status: accepted
- Date: 2026-12-11
- Deciders: Roy

## Context

Buyers reach a single store from a WhatsApp, Instagram or Google link and usually order once. Few would
install an app for that.

## Decision

- The Expo app (Stages 9–10) serves sellers only. Buyers use the server-rendered web storefront.
- A buyer app is a future roadmap item after Stage 10, started when analytics show buyers returning across
  stores (repeat cross-store orders, `/explore` traffic). Thresholds are set once analytics exist.

## Consequences

- Public catalogue and checkout endpoints are still part of `/api/v1`, so a buyer app needs no backend
  rewrite. Optional buyer accounts can be added without changing orders.
