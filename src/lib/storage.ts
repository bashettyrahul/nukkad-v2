import { publicEnv } from "@/lib/env";

export const CATALOG_BUCKET = "catalog";

/**
 * Public URL for a catalogue image, resized by Supabase image transformations.
 * Paths are stored in the DB (e.g. "{store_id}/{uuid}.webp"), never full URLs,
 * so the storage provider or CDN can change without a data migration.
 */
export function catalogImageUrl(path: string, width = 800): string {
  const base = publicEnv.NEXT_PUBLIC_SUPABASE_URL;
  return `${base}/storage/v1/render/image/public/${CATALOG_BUCKET}/${path}?width=${width}&resize=contain&quality=75`;
}
