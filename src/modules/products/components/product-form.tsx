"use client";
import { CheckCircle2, Eye, IndianRupee, NotebookPen, Package, Tag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { controlClass } from "@/components/ui/field";
import { discountPercent, ItemCard } from "@/components/ui/item-card";
import { cx } from "@/lib/cx";
import { rupeesToPaise } from "@/lib/money";
import { idle } from "@/lib/result";
import { createProduct } from "../actions";
import { MAX_PHOTOS, PhotoUploader, type Photo } from "./photo-uploader";
import { ProductVisual } from "./product-visual";

const NEW_SECTION = "__new__";

function Section({
  icon,
  title,
  aside,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  aside?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-line bg-surface shadow-card rounded-card flex flex-col gap-4 border p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-headline-sm [&_svg]:text-brand flex items-center gap-2 [&_svg]:size-5">
          {icon} {title}
        </h2>
        {aside && <span className="text-ink-soft text-xs">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function FieldError({ messages }: { messages?: string[] }) {
  return messages?.length ? (
    <span className="text-danger text-sm font-medium" role="alert">
      {messages[0]}
    </span>
  ) : null;
}

/** Add item: photos, details, pricing, stock, with a live preview of the shop card. */
export function ProductForm({
  storeId,
  sections,
  fallbackEmoji,
  doneHref,
}: {
  storeId: string;
  sections: string[];
  fallbackEmoji: string;
  doneHref: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(createProduct, idle);
  const errors = state?.ok === false ? state.fieldErrors : undefined;

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [compareAt, setCompareAt] = useState("");
  const [sectionChoice, setSectionChoice] = useState(sections.length ? "" : NEW_SECTION);
  const [newSection, setNewSection] = useState("");
  const [stock, setStock] = useState("");

  useEffect(() => {
    if (state?.ok) router.push(doneHref);
  }, [state, router, doneHref]);

  const pricePaise = rupeesToPaise(price) ?? 0;
  const comparePaise = rupeesToPaise(compareAt);
  const off = discountPercent(pricePaise, comparePaise);
  const section = sectionChoice === NEW_SECTION ? newSection.trim() : sectionChoice;

  return (
    <form action={action} className="pb-44 lg:grid lg:grid-cols-[1fr_360px] lg:items-start lg:gap-8 lg:pb-0">
      {photos.map((p) => (
        <input key={p.path} type="hidden" name="imagePaths" value={p.path} />
      ))}
      <input type="hidden" name="section" value={section} />

      <div className="flex flex-col gap-4">
        {/* Photos */}
        <section className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between">
            <span className="text-label-lg">Item photos (up to {MAX_PHOTOS})</span>
            <span className="text-brand text-label-sm">
              {photos.length} of {MAX_PHOTOS} added
            </span>
          </div>
          <p className="text-ink-soft text-xs">The first photo is the one buyers see first.</p>
          <PhotoUploader storeId={storeId} photos={photos} onChange={setPhotos} />
        </section>

        <Section icon={<NotebookPen />} title="Basic details">
          <label className="flex flex-col gap-1.5">
            <span className="text-label-md">Item name</span>
            <input
              name="name"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Belgian chocolate truffle cake"
              aria-invalid={Boolean(errors?.name)}
              className={controlClass}
            />
            <FieldError messages={errors?.name} />
          </label>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="section-choice" className="text-label-md">
              Section <span className="text-ink-soft font-normal">(groups items in your shop)</span>
            </label>
            {sections.length > 0 && (
              <select
                id="section-choice"
                value={sectionChoice}
                onChange={(e) => setSectionChoice(e.target.value)}
                className={cx(controlClass, "appearance-none")}
              >
                <option value="">No section</option>
                {sections.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}

                <option value={NEW_SECTION}>+ New section…</option>
              </select>
            )}
            {sectionChoice === NEW_SECTION && (
              <input
                id={sections.length ? undefined : "section-choice"}
                value={newSection}
                maxLength={40}
                onChange={(e) => setNewSection(e.target.value)}
                placeholder="e.g. Cakes, Earrings, Tiffin"
                aria-label="New section name"
                className={controlClass}
              />
            )}
            <FieldError messages={errors?.section} />
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-label-md">Short description</span>
            <textarea
              name="description"
              rows={3}
              maxLength={4000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Rich dark chocolate ganache with moist sponge. Baked fresh on order."
              className={cx(controlClass, "resize-none")}
            />
            <span className="text-ink-soft text-xs">1–2 lines on taste, size or how it&apos;s made.</span>
          </label>
        </Section>

        <Section icon={<IndianRupee />} title="Pricing">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-label-md">Selling price</span>
              <span className="relative">
                <span className="text-brand pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-bold">
                  ₹
                </span>
                <input
                  name="price"
                  required
                  inputMode="decimal"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="450"
                  aria-invalid={Boolean(errors?.price)}
                  className={cx(controlClass, "text-price pl-9")}
                />
              </span>
              <FieldError messages={errors?.price} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-label-md text-ink-soft">
                Original price <span className="font-normal">(optional)</span>
              </span>
              <span className="relative">
                <span className="text-ink-soft pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-bold">
                  ₹
                </span>
                <input
                  name="compareAt"
                  inputMode="decimal"
                  value={compareAt}
                  onChange={(e) => setCompareAt(e.target.value)}
                  placeholder="550"
                  aria-invalid={Boolean(errors?.compareAt)}
                  className={cx(controlClass, "text-headline-md text-ink-soft pl-9")}
                />
              </span>
              <FieldError messages={errors?.compareAt} />
            </label>
          </div>
          {off > 0 && (
            <p className="bg-mint text-brand-strong text-label-md flex items-center gap-2 rounded-xl p-3">
              <Tag className="size-4 shrink-0" /> Buyers will see a {off}% OFF badge
            </p>
          )}
        </Section>

        <Section icon={<Package />} title="Stock" aside="Optional">
          <label className="flex flex-col gap-1.5">
            <span className="text-label-md">How many can you sell?</span>
            <input
              name="stock"
              inputMode="numeric"
              value={stock}
              onChange={(e) => setStock(e.target.value.replace(/\D/g, ""))}
              placeholder="Leave empty if you make to order"
              aria-invalid={Boolean(errors?.stock)}
              className={controlClass}
            />
            <span className="text-ink-soft text-xs">When it reaches 0 the item shows as Sold out.</span>
            <FieldError messages={errors?.stock} />
          </label>
        </Section>

        {state?.ok === false && !errors && (
          <p className="bg-danger-soft text-danger rounded-xl p-3 text-sm font-medium" role="alert">
            {state.error}
          </p>
        )}
      </div>

      {/* Preview + actions */}
      <aside className="mt-6 flex flex-col gap-3 lg:sticky lg:top-8 lg:mt-0">
        <div className="flex items-center justify-between">
          <h2 className="text-headline-sm flex items-center gap-2">
            <Eye className="text-brand size-5" /> Shop preview
          </h2>
          <span className="text-brand text-label-sm flex items-center gap-1">
            <span className="bg-brand size-2 animate-pulse rounded-full" /> Live
          </span>
        </div>
        <ul className="mx-auto w-full max-w-[240px] lg:max-w-none">
          <ItemCard
            name={name || "Your item name"}
            description={description || null}
            eyebrow={section || null}
            pricePaise={pricePaise}
            compareAtPaise={comparePaise}
            soldOut={stock === "0"}
            media={
              photos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element -- local preview
                <img src={photos[0].preview} alt="" className="size-full object-cover" />
              ) : (
                <ProductVisual
                  name={name || "Item"}
                  fallbackEmoji={fallbackEmoji}
                  className="size-full"
                  emojiClassName="text-6xl"
                />
              )
            }
            action={
              <span className="bg-brand text-label-lg flex h-11 items-center justify-center rounded-xl text-white">
                + Add
              </span>
            }
          />
        </ul>

        <div className="border-line bg-surface/95 shadow-bar fixed inset-x-0 bottom-16 z-20 border-t px-4 pt-3 pb-1 backdrop-blur-md lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
          <div className="mx-auto flex max-w-md flex-col gap-1">
            <button name="visible" value="1" className={buttonClass("primary", "lg", true)} disabled={pending}>
              <CheckCircle2 className="size-5" /> {pending ? "Saving…" : "Save and publish"}
            </button>
            <button
              name="visible"
              value="0"
              disabled={pending}
              className="text-ink-soft hover:text-ink text-label-md h-10 disabled:opacity-50"
            >
              Save as hidden draft
            </button>
          </div>
        </div>
      </aside>
    </form>
  );
}
