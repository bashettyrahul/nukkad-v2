"use client";
import { Camera, ImagePlus, Loader2, Plus, X } from "lucide-react";
import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { cx } from "@/lib/cx";
import { discardCatalogImage, uploadCatalogImage } from "@/lib/upload";

export const MAX_PHOTOS = 5;

export type Photo = { path: string; preview: string };

/**
 * Up to 5 item photos, uploaded straight to the catalogue bucket under the seller's store folder
 * (storage RLS only allows the owner). The form receives the stored paths as `imagePaths`.
 */
export function PhotoUploader({
  storeId,
  photos,
  onChange,
}: {
  storeId: string;
  photos: Photo[];
  onChange: Dispatch<SetStateAction<Photo[]>>;
}) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const room = MAX_PHOTOS - photos.length - busy;

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const picked = [...files].filter((f) => f.type.startsWith("image/")).slice(0, Math.max(0, room));
    if (!picked.length) return;
    setBusy((n) => n + picked.length);
    const added: Photo[] = [];
    for (const file of picked) {
      try {
        added.push(await uploadCatalogImage(storeId, file));
      } catch {
        setError("A photo couldn't be uploaded. Use a JPG, PNG or WebP photo under 5 MB.");
      } finally {
        setBusy((n) => n - 1);
      }
    }
    onChange((current) => [...current, ...added]); // functional: uploads can overlap
  }

  function remove(p: Photo) {
    onChange((current) => current.filter((x) => x.path !== p.path));
    URL.revokeObjectURL(p.preview);
    discardCatalogImage(p.path); // not attached to any item yet
  }

  const tile = "relative size-28 shrink-0 snap-start overflow-hidden rounded-2xl";

  return (
    <div>
      <div className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pt-1 pb-1 lg:mx-0 lg:scroll-px-0 lg:flex-wrap lg:px-0">
        {photos.map((p, i) => (
          <div key={p.path} className={cx(tile, "bg-cream shadow-card")}>
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the uploaded file */}
            <img src={p.preview} alt={`Photo ${i + 1}`} className="size-full object-cover" />
            {i === 0 && (
              <span className="bg-brand text-label-sm absolute inset-x-1.5 bottom-1.5 rounded-md py-0.5 text-center text-white">
                Cover photo
              </span>
            )}
            <button
              type="button"
              onClick={() => remove(p)}
              aria-label={`Remove photo ${i + 1}`}
              className="bg-surface/90 shadow-card absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-full"
            >
              <X className="size-4" />
            </button>
          </div>
        ))}
        {Array.from({ length: busy }, (_, i) => (
          <div key={`busy-${i}`} className={cx(tile, "bg-cream flex items-center justify-center")}>
            <Loader2 className="text-brand size-6 animate-spin" />
          </div>
        ))}
        {room > 0 && (
          <>
            <button
              type="button"
              onClick={() => camera.current?.click()}
              className={cx(tile, "bg-cream hover:bg-line/60 flex flex-col items-center justify-center gap-1.5")}
            >
              <span className="bg-surface text-brand flex size-9 items-center justify-center rounded-full">
                <Camera className="size-5" />
              </span>
              <span className="text-label-sm">Take photo</span>
            </button>
            <button
              type="button"
              onClick={() => gallery.current?.click()}
              className={cx(tile, "bg-cream hover:bg-line/60 flex flex-col items-center justify-center gap-1.5")}
            >
              <span className="bg-surface text-brand flex size-9 items-center justify-center rounded-full">
                <ImagePlus className="size-5" />
              </span>
              <span className="text-label-sm">Gallery</span>
            </button>
          </>
        )}
        {Array.from({ length: Math.max(0, room - 2) }, (_, i) => (
          <div
            key={`empty-${i}`}
            className={cx(tile, "border-line text-line flex items-center justify-center border border-dashed")}
            aria-hidden
          >
            <Plus className="size-6" />
          </div>
        ))}
      </div>
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          void upload(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={gallery}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="sr-only"
        onChange={(e) => {
          void upload(e.target.files);
          e.target.value = "";
        }}
      />
      {error && (
        <p className="text-danger mt-2 text-sm font-medium" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
