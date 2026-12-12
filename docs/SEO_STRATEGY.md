# SEO strategy

Goal: published, complete stores and their products are found on Google, without thin or duplicate pages.

## URLs (ADR 0006)

- Store `https://thenukkad.store/{handle}`; product `/{handle}/{product-slug}`.
- Changed handles/slugs → 301 via `handle_redirects`; MVP links → 301 after migration; `/p/` → 301.
- Deleted store → 410; unknown → 404.

## Indexing rules

A store is indexable (`stores.is_indexable`, computed by a job) when it is published, not deleted, has a
name and a description of at least 50 characters, at least 3 visible products with photos and prices, and
the seller has not turned search visibility off. Otherwise: `noindex, follow` and absent from the sitemap.
Products are indexable when their store is and they are visible, priced and have an image.

## Per page

| Page    | Title                                          | Description                                | Structured data                                                                                                        | Other                                                 |
| ------- | ---------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Store   | `seo_title` or "{name} – {category} in {city}" | `seo_description` or tagline/story excerpt | `LocalBusiness` (subtype from `business_categories.schema_org_type`) with name, address/city, telephone only when real | canonical, OG image from cover/logo, `BreadcrumbList` |
| Product | "{product} – {store}"                          | first 155 chars of description             | `Product` + `Offer` (price from paise in INR, availability from stock) only with a price and an image                  | canonical, OG image, breadcrumb                       |
| Home    | Nukkad brand                                   | value proposition                          | `Organization`, `WebSite`                                                                                              | —                                                     |

No ratings markup until real reviews exist (Stage 7).

## Technical

- Server rendering with cached data tagged per store (existing v2 pattern).
- `app/sitemap.ts` as an index of sitemaps of up to 10,000 URLs each, `lastmod` from `updated_at`.
- `app/robots.ts`: allow `/`, disallow `/dashboard`, `/admin`, `/api`, `/order`, `/login`.
- Images: pre-sized WebP with width/height, `alt` from product name, lazy below the fold.
- Internal links: store ↔ products, breadcrumbs; later category pages.
- Tests: JSON-LD validated against schema in unit tests; Playwright checks status codes, canonical and
  `noindex` rules.

## Google tools

- Search Console: domain property for `thenukkad.store` owned by Nukkad; submit the sitemap index.
- Analytics: PostHog for product analytics; GA4 optional.
- Google Business Profile: sellers manage their own; the store page links to it; a help article explains how.

## Discovery (Stage 7)

`/explore`, `/explore/{category}`, `/explore/{city}` only for combinations with enough indexable stores
(threshold set from data), to avoid thousands of thin pages.
