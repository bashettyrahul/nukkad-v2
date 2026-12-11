"use client";
import { ArrowRight, Info, Link2, MapPin, MessageCircle, Pencil, Store } from "lucide-react";
import { useActionState, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { controlClass } from "@/components/ui/field";
import { cx } from "@/lib/cx";
import { idle } from "@/lib/result";
import { slugify } from "@/lib/slug";
import { createStore } from "../actions";
import { STORE_CATEGORIES } from "../schemas";

const iconInput = cx(controlClass, "h-[52px] pl-12");

/** Onboarding step 1. Posts to `createStore`, which redirects to step 2. */
export function CreateStoreForm({ host }: { host: string }) {
  const [state, action, pending] = useActionState(createStore, idle);
  const [handle, setHandle] = useState("");
  const [handleTouched, setHandleTouched] = useState(false);
  const [editingHandle, setEditingHandle] = useState(false);
  const [category, setCategory] = useState<string>(STORE_CATEGORIES[0].id);
  // Controlled, so a server error (e.g. "handle taken") doesn't wipe what the seller typed.
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const errors = state?.ok === false ? state.fieldErrors : undefined;

  return (
    <form action={action} className="mt-6 flex flex-col gap-6 pb-32 lg:pb-0">
      {/* Shop name + live link preview */}
      <div className="flex flex-col gap-2">
        <label htmlFor="shop-name" className="text-label-lg">
          Shop name
        </label>
        <span className="relative">
          <Store className="text-ink-soft pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2" />
          <input
            id="shop-name"
            name="name"
            required
            minLength={2}
            maxLength={80}
            placeholder="e.g. Rida's Home Bakery"
            autoComplete="organization"
            aria-invalid={Boolean(errors?.name)}
            className={iconInput}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!handleTouched) setHandle(slugify(e.target.value, 30));
            }}
          />
        </span>
        <FieldError messages={errors?.name} />

        <div className="border-line bg-surface shadow-card mt-1 rounded-2xl border p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-label-md text-brand flex min-w-0 items-center gap-1.5">
              <Link2 className="size-4 shrink-0" />
              <span className="truncate">
                {host}/{handle || "your-shop"}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setEditingHandle((v) => !v)}
              className="bg-cream text-ink text-label-sm inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5"
            >
              <Pencil className="size-3" /> {editingHandle ? "Done" : "Edit link"}
            </button>
          </div>
          <input
            name="handle"
            required
            value={handle}
            aria-label="Shop link"
            aria-invalid={Boolean(errors?.handle)}
            onChange={(e) => {
              setHandleTouched(true);
              setHandle(e.target.value.toLowerCase().replace(/\s+/g, "-"));
            }}
            className={cx(controlClass, "mt-2 min-h-11 py-2", !editingHandle && !errors?.handle && "sr-only")}
          />
          <p className="text-ink-soft mt-1.5 flex items-center gap-1 text-xs">
            <Info className="size-3.5 shrink-0" /> This is the link you&apos;ll share with customers.
          </p>
          <FieldError messages={errors?.handle} />
        </div>
      </div>

      {/* City */}
      <div className="flex flex-col gap-2">
        <label htmlFor="city" className="text-label-lg">
          City / neighbourhood
        </label>
        <span className="relative">
          <MapPin className="text-ink-soft pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2" />
          <input
            id="city"
            name="city"
            required
            minLength={2}
            maxLength={80}
            placeholder="e.g. Mira Road, Mumbai"
            autoComplete="address-level2"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            aria-invalid={Boolean(errors?.city)}
            className={iconInput}
          />
        </span>
        <span className="text-ink-soft text-xs">Shown on your shop so nearby customers know you&apos;re close.</span>
        <FieldError messages={errors?.city} />
      </div>

      {/* Category chips (radio group) */}
      <fieldset className="flex flex-col gap-2">
        <legend className="text-label-lg mb-2 flex w-full items-center justify-between">
          What do you sell?
          <span className="text-ink-soft text-xs font-normal">Pick the closest</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {STORE_CATEGORIES.map((c) => (
            <label
              key={c.id}
              className={cx(
                "text-label-md has-[:focus-visible]:ring-brand/40 flex h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 transition-colors has-[:focus-visible]:ring-3",
                category === c.id ? "bg-brand text-white" : "border-line bg-surface text-ink hover:bg-cream border",
              )}
            >
              <input
                type="radio"
                name="category"
                value={c.id}
                checked={category === c.id}
                onChange={() => setCategory(c.id)}
                className="sr-only"
              />
              <span aria-hidden>{c.emoji}</span>
              {c.label}
            </label>
          ))}
        </div>
        <FieldError messages={errors?.category} />
      </fieldset>

      {/* WhatsApp */}
      <div className="flex flex-col gap-2">
        <label htmlFor="whatsapp" className="text-label-lg">
          WhatsApp number for orders
        </label>
        <span className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3 flex -translate-y-1/2 items-center gap-1.5">
            <span className="bg-whatsapp text-ink flex size-6 items-center justify-center rounded-full">
              <MessageCircle className="size-3.5" />
            </span>
            <span className="text-label-lg">+91</span>
          </span>
          <input
            id="whatsapp"
            name="whatsapp"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            required
            placeholder="98765 43210"
            aria-invalid={Boolean(errors?.whatsapp)}
            className={cx(controlClass, "h-[52px] pl-[5.5rem] tracking-wide")}
          />
        </span>
        <FieldError messages={errors?.whatsapp} />
        <p className="bg-mint/70 text-ink-soft flex items-start gap-2 rounded-xl p-3 text-xs leading-snug">
          <MessageCircle className="text-brand mt-0.5 size-4 shrink-0" />
          Customers send their orders straight to this WhatsApp number.
        </p>
      </div>

      {state?.ok === false && (
        <p className="bg-danger-soft text-danger rounded-xl p-3 text-sm font-medium" role="alert">
          {state.error}
        </p>
      )}

      {/* Sticky action bar on phones, inline on desktop */}
      <div className="border-line bg-surface/95 shadow-bar fixed inset-x-0 bottom-0 z-30 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <span className="shrink-0">
            <span className="text-ink-soft block text-xs">Next up</span>
            <span className="text-label-md block">Add first item</span>
          </span>
          <button className={cx(buttonClass("primary", "lg", true), "flex-1")} disabled={pending}>
            {pending ? "Creating your shop…" : "Continue"}
            {!pending && <ArrowRight className="size-5" />}
          </button>
        </div>
      </div>
    </form>
  );
}

function FieldError({ messages }: { messages?: string[] }) {
  return messages?.length ? (
    <span className="text-danger text-sm font-medium" role="alert">
      {messages[0]}
    </span>
  ) : null;
}
