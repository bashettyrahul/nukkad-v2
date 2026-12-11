# Image storage (ADR 0008)

| Step | What happens                                                                                                                                                                                      |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Device compresses and crops (keep the MVP crop tool; ~1600 px long edge; HEIC → JPEG/WebP on device)                                                                                              |
| 2    | `POST /api/v1/media/uploads` with type, bytes, sha256 → plan checks (`storage.bytes`, count) → dedupe by sha256 → signed upload URL                                                               |
| 3    | Client uploads the original to the private `originals` bucket at `{store_id}/{asset_id}`                                                                                                          |
| 4    | `finalize` enqueues a job (`domain_events` → Supabase Queues)                                                                                                                                     |
| 5    | Job sniffs bytes (JPEG/PNG/WebP only), strips EXIF/GPS, writes WebP 160/480/960/1600 px to public `catalog` at `{store_id}/{asset_id}/{size}.webp`, records `media_variants`, marks asset `ready` |
| 6    | Storefront cache tag invalidated                                                                                                                                                                  |

- **Paths, not URLs**, in the database. URLs come from `ImageStorageProvider.publicUrl(path, size)`.
- **Provider interface**: `createSignedUpload`, `put`, `delete`, `publicUrl`, `signedUrl`. Adapters:
  `SupabaseStorageProvider` now; `CloudflareR2StorageProvider` when cached egress is well past the 250 GB
  included in Supabase Pro (about 5,000 active stores in `COST_ESTIMATION.md`).
- **Private files** (exports, invoices) live in private buckets, served by short-lived signed URLs.
- **Usage** per store: `store_media_bytes(store_id)` (draft 04) against `storage.bytes`.
- **Cleanup**: deleted products orphan their assets; a nightly job deletes orphans older than 7 days.
- **Caching**: immutable paths with long `Cache-Control`; a replaced image gets a new asset id.
- **MVP migration**: copy objects from `product-images` into the new layout and create assets/variants.
