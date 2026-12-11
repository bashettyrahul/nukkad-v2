# ADR 0006: Public URLs and the canonical domain

- Status: accepted
- Date: 2026-12-11
- Deciders: Roy

## Decision

- Canonical domain: `https://thenukkad.store` (links are already in circulation on WhatsApp and Instagram).
- Store: `/{handle}`. Product: `/{handle}/{product-slug}` (replaces v2's `/{handle}/p/{slug}`).
- Reserved words under a handle, for future store sub-pages, may not be product slugs:
  `about`, `category`, `c`, `reviews`, `contact`, `cart`, `checkout`, `order`, `p`.
- Reserved handles must cover every top-level route; add `order`, `explore`, `sitemap`, `robots`, `api`,
  `v1`, `admin`, `dashboard`, `login`, `signup`, `pricing`, `legal`, `help`.
- A changed handle or product slug is kept in a redirects table and answers with a 301.
- MVP links `/?page=store&store=<handle>[&product=<id>]` redirect to the canonical URL after migration.

## Consequences

- Product slugs are validated against the reserved list in the database and in Zod.
- The `/p/` route stays as a 301 for any link shared during beta.
