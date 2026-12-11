"use client";
import { ArrowRight, Eye, Lock, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { controlClass, Field } from "@/components/ui/field";
import { cx } from "@/lib/cx";
import { formatINR, rupeesToPaise } from "@/lib/money";
import { idle } from "@/lib/result";
import { createProduct } from "../actions";
import { ProductVisual } from "./product-visual";

const NAME_MAX = 120;

/** Onboarding step 2: one item, with a live preview of how buyers will see it. */
export function FirstItemForm({ fallbackEmoji, nextHref }: { fallbackEmoji: string; nextHref: string }) {
  const [state, action, pending] = useActionState(createProduct, idle);
  const router = useRouter();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [section, setSection] = useState("");
  const errors = state?.ok === false ? state.fieldErrors : undefined;

  useEffect(() => {
    if (state?.ok) router.push(nextHref);
  }, [state, router, nextHref]);

  const pricePaise = rupeesToPaise(price);

  return (
    <form action={action} className="mt-6 pb-40 lg:grid lg:grid-cols-[1fr_340px] lg:items-start lg:gap-10 lg:pb-0">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="item-name" className="text-label-lg flex items-baseline justify-between">
            Item name
            <span className="text-ink-soft text-xs font-normal tabular-nums">
              {name.length}/{NAME_MAX}
            </span>
          </label>
          <input
            id="item-name"
            name="name"
            required
            maxLength={NAME_MAX}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Belgian chocolate cake"
            aria-invalid={Boolean(errors?.name)}
            className={cx(controlClass, "h-[52px]")}
          />
          {errors?.name && <span className="text-danger text-sm font-medium">{errors.name[0]}</span>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="item-price" className="text-label-lg">
              Price
            </label>
            <span className="relative">
              <span className="text-headline-sm text-brand pointer-events-none absolute top-1/2 left-4 -translate-y-1/2">
                ₹
              </span>
              <input
                id="item-price"
                name="price"
                required
                inputMode="decimal"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0"
                aria-invalid={Boolean(errors?.price)}
                className={cx(controlClass, "text-price h-[52px] pl-9")}
              />
            </span>
            {errors?.price && <span className="text-danger text-sm font-medium">{errors.price[0]}</span>}
          </div>
          <Field
            label="Section"
            name="section"
            optional
            maxLength={40}
            value={section}
            onChange={(e) => setSection(e.target.value)}
            placeholder="Cakes"
            className="h-[52px]"
            error={errors?.section}
          />
        </div>

        <Field
          label="Size or short description"
          name="description"
          optional
          maxLength={4000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. 500g, serves 4"
          className="h-[52px]"
          error={errors?.description}
        />

        <p className="bg-cream text-ink-soft flex items-start gap-2.5 rounded-xl p-3 text-xs leading-snug">
          <Lock className="text-brand mt-0.5 size-4 shrink-0" />
          You can change the price, add photos, or hide this item any time from My items.
        </p>

        {state?.ok === false && !errors && (
          <p className="bg-danger-soft text-danger rounded-xl p-3 text-sm font-medium" role="alert">
            {state.error}
          </p>
        )}
      </div>

      {/* Live preview: exactly the card buyers will see */}
      <aside className="mt-6 lg:sticky lg:top-24 lg:mt-0">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-label-md text-ink flex items-center gap-1.5 uppercase">
            <Eye className="text-brand size-4" /> Live preview
          </span>
          <span className="text-ink-soft text-xs">What buyers see</span>
        </div>
        <div className="border-line bg-surface shadow-raised flex gap-3 rounded-2xl border p-3 lg:flex-col">
          <ProductVisual
            name={name || "Item"}
            fallbackEmoji={fallbackEmoji}
            className="size-28 shrink-0 rounded-xl lg:aspect-square lg:size-auto lg:w-full"
            emojiClassName="text-5xl lg:text-7xl"
          />
          <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
            <div>
              {section && <span className="text-label-sm text-brand block truncate">{section}</span>}
              <p className={cx("text-headline-sm truncate", !name && "text-ink-soft")}>{name || "Your item name"}</p>
              <p className="text-ink-soft truncate text-xs">{description || "Size or description"}</p>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-price text-brand">{pricePaise !== null ? formatINR(pricePaise) : "₹0"}</span>
              <span className="bg-brand text-label-sm flex h-8 items-center gap-1 rounded-full px-3 text-white">
                <Plus className="size-3.5" /> Add
              </span>
            </div>
          </div>
        </div>
        <p className="text-ink-soft mt-2 text-xs">No photo yet? We show a friendly picture until you add one.</p>

        <div className="border-line bg-surface/95 shadow-bar fixed inset-x-0 bottom-0 z-30 border-t px-4 pt-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:static lg:mt-6 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
          <div className="mx-auto flex max-w-xl flex-col gap-1">
            <button className={buttonClass("primary", "lg", true)} disabled={pending}>
              {pending ? "Saving…" : "Save item & finish"}
              {!pending && <ArrowRight className="size-5" />}
            </button>
            <Link
              href={nextHref}
              className="text-ink-soft hover:text-ink text-label-md flex h-10 items-center justify-center"
            >
              Skip for now, I&apos;ll add items later
            </Link>
          </div>
        </div>
      </aside>
    </form>
  );
}
