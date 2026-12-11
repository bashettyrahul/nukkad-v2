import { CATALOG_BUCKET } from "./storage";
import { createBrowserSupabase } from "./supabase/browser";

const MAX_SIDE = 1600;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // catalog bucket limit

/** Shrinks a photo to WebP (max 1600px) in the browser: smaller uploads on mobile data. */
async function toWebp(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.85));
    if (blob) return blob;
  } catch {
    // fall through: upload the original if the browser can't re-encode it
  }
  return file;
}

/**
 * Browser-only. Uploads an image to `catalog/{storeId}/{uuid}.webp`.
 * Storage RLS only lets the store's owner write into that folder.
 * Returns the stored path and a local preview URL.
 */
export async function uploadCatalogImage(storeId: string, file: File) {
  const blob = await toWebp(file);
  if (blob.size > MAX_UPLOAD_BYTES) throw new Error("too_big");
  const type = blob.type || file.type;
  const ext = type === "image/webp" ? "webp" : type === "image/png" ? "png" : "jpg";
  const path = `${storeId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await createBrowserSupabase()
    .storage.from(CATALOG_BUCKET)
    .upload(path, blob, { contentType: type, cacheControl: "31536000" });
  if (error) throw error;
  return { path, preview: URL.createObjectURL(blob) };
}

/** Best-effort delete of an upload that was never saved. */
export function discardCatalogImage(path: string) {
  void createBrowserSupabase().storage.from(CATALOG_BUCKET).remove([path]);
}
