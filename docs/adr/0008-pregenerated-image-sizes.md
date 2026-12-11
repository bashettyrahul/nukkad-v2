# ADR 0008: Generate image sizes at upload instead of on-the-fly transforms

- Status: accepted
- Date: 2026-12-11

## Context

`lib/storage.ts` serves every catalogue image through Supabase image transformations. On the Pro plan these
are billed per origin image: 100 included, then $5 per 1,000 (https://supabase.com/pricing). With about 60
product images per store this is roughly $300 a month at 1,000 stores, more than the rest of the stack.

## Decision

- Originals are uploaded to a private bucket through signed upload URLs issued after plan checks.
- A background job validates the file by its bytes, strips metadata, de-duplicates by sha256 per store, and
  writes WebP sizes 160, 480, 960 and 1600 px to the public `catalog` bucket at immutable paths.
- The database stores paths only. URLs come from an `ImageStorageProvider` (Supabase now; Cloudflare R2
  adapter when egress cost justifies it, see `docs/COST_ESTIMATION.md`).
- iPhone HEIC photos are converted to JPEG/WebP on the device before upload.

## Consequences

- No per-image transform fee; CPU cost moves to the job runner.
- `media_assets` and `media_variants` tables track ownership and bytes per store for plan limits.
