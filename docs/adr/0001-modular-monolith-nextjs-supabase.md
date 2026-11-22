# ADR 0001: Modular monolith on Next.js + Supabase

- Status: accepted
- Date: 2026-11-22
- Deciders: Roy (Rahul Bashetty), Praveen Yadav

## Context

Nukkad v1 is a 5,500-line vanilla JS file talking to Supabase directly from the browser.
It has no build step, no tests, client-side admin checks and prices stored as text.
We need a v2 that a small team can ship by 1 December 2026 and keep growing for years.

## Decision

- One Next.js 16 (App Router, TypeScript) app on Vercel, organised as domain modules under
  `src/modules`, with import boundaries enforced by ESLint.
- Keep Supabase (Postgres, Auth, Storage). Move all business writes to the server.
- Put order placement in a transactional Postgres function.
- Integrate payments and messaging behind interfaces.

## Alternatives considered

- **Keep vanilla JS**: fastest for a few days, but no SEO, no types, no tests, hard to staff.
- **Separate backend (NestJS/Express) + SPA**: more moving parts and two deploys for a two-person team.
- **MongoDB**: orders, line items and payments are relational and need transactions; Postgres fits.
- **Microservices**: premature; the module boundaries keep that option open.

## Consequences

- Faster delivery and one place to reason about security.
- Vendor coupling to Vercel and Supabase is accepted; both are standard Postgres/Node underneath
  and can be self-hosted if needed.
