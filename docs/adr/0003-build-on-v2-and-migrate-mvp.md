# ADR 0003: Build on v2 and migrate MVP stores into it

- Status: accepted
- Date: 2026-12-11
- Deciders: Roy

## Context

The live MVP (`praveeny319/thenukkad`) is one 5,710-line browser script talking to Supabase directly.
Orders are inserted by the browser with prices as text, the database schema and its RLS policies are
not in the repository, and there are no tests. v2 already has a typed modular monolith, migrations with
RLS, server-side order pricing and database security tests. The Stage 1 audit (11 Dec 2026) compared both.

## Decision

- All new product work happens in this repository.
- The MVP is frozen for features. It receives bug fixes and security fixes only, each with Roy's approval.
- MVP stores, products, images and orders are migrated into v2 at the end of Stage 5, once v2 covers the
  MVP features sellers use (store editing, product photos, QR and story cards, admin delete/restore).
- Migration is a scripted, repeatable import: dry run on staging with a reconciliation report, an announced
  write freeze on the MVP, a final import, then the domain moves to v2. The MVP project stays read-only for
  90 days as a fallback.
- Every old MVP link (`/?page=store&store=<handle>&product=<id>`) permanently redirects to its v2 URL.

## Alternatives considered

- **Keep extending the MVP**: fastest this week, but every new feature inherits browser-side writes, no
  SEO and no tests.
- **Rewrite without migrating**: asks live sellers to start over; unacceptable.

## Consequences

- Two codebases run in parallel until cutover; the feature freeze keeps them from drifting.
- Migration needs the MVP's real schema; it is collected with a read-only query set
  (`docs/drafts/mvp-readonly-security-check.sql`).
