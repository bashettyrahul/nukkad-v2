"use client";
import { Camera, Check, CheckCircle2, Copy, Link2, Loader2, MessageCircle, Palette, Store, Trash2 } from "lucide-react";
import { useActionState, useRef, useState, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { controlClass } from "@/components/ui/field";
import { cx } from "@/lib/cx";
import { idle } from "@/lib/result";
import { discardCatalogImage, uploadCatalogImage } from "@/lib/upload";
import { updateStore } from "../actions";
import { STORE_CATEGORIES, THEME_COUNT } from "../schemas";
import { AcceptingOrdersSwitch } from "./accepting-orders-switch";
import { STORE_THEMES } from "./store-header";

const THEME_NAMES = ["Peach", "Mint", "Rose", "Butter", "Pistachio", "Rosewater", "Lemon", "Apricot"];

export type SettingsStore = {
  id: string;
  handle: string;
  name: string;
  tagline: string | null;
  story: string | null;
  category: string;
  city: string;
  whatsappLocal: string;
  theme: number;
  logoPath: string | null;
  logoUrl: string | null;
  isAcceptingOrders: boolean;
};

function Card({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="border-line bg-surface shadow-card rounded-card flex flex-col gap-4 border p-4">
      <h2 className="text-headline-sm [&_svg]:text-brand flex items-center gap-2 [&_svg]:size-5">
        {icon} {title}
      </h2>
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

/** My shop settings: look, about, link, orders. Saves through `updateStore`. */
export function ShopSettingsForm({ store, url }: { store: SettingsStore; url: string }) {
  const [state, action, pending] = useActionState(updateStore, idle);
  const errors = state?.ok === false ? state.fieldErrors : undefined;
  const [dirty, setDirty] = useState(false);
  const [savedOnce, setSavedOnce] = useState(false);

  // Controlled so values survive the form reset React does after an action.
  const [name, setName] = useState(store.name);
  const [tagline, setTagline] = useState(store.tagline ?? "");
  const [story, setStory] = useState(store.story ?? "");
  const [category, setCategory] = useState(store.category);
  const [city, setCity] = useState(store.city);
  const [whatsapp, setWhatsapp] = useState(store.whatsappLocal);
  const [theme, setTheme] = useState(store.theme % THEME_COUNT);
  const [logo, setLogo] = useState<{ path: string | null; url: string | null }>({
    path: store.logoPath,
    url: store.logoUrl,
  });
  const [uploading, setUploading] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const change =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setDirty(true);
    };
  const emoji = STORE_CATEGORIES.find((c) => c.id === category)?.emoji ?? "🛍️";
  const saved = state?.ok === true && !dirty;

  async function pickLogo(file: File | undefined) {
    if (!file) return;
    setLogoError(null);
    setUploading(true);
    try {
      const up = await uploadCatalogImage(store.id, file);
      if (logo.path && logo.path !== store.logoPath) discardCatalogImage(logo.path);
      setLogo({ path: up.path, url: up.preview });
      setDirty(true);
    } catch {
      setLogoError("Couldn't upload that photo. Use a JPG, PNG or WebP under 5 MB.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form
      action={action}
      onSubmit={() => {
        setDirty(false);
        setSavedOnce(true);
      }}
      className="flex flex-col gap-4 pb-40 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:pb-0"
    >
      <input type="hidden" name="theme" value={theme} />
      <input type="hidden" name="logoPath" value={logo.path ?? ""} />

      <div className="flex flex-col gap-4 lg:col-span-7">
        <Card icon={<Palette />} title="Look">
          {/* Logo */}
          <div className="flex items-center gap-4">
            <span className="relative shrink-0">
              <span className="bg-cream flex size-16 items-center justify-center overflow-hidden rounded-2xl text-3xl">
                {uploading ? (
                  <Loader2 className="text-brand size-6 animate-spin" />
                ) : logo.url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- storage URL or local preview
                  <img src={logo.url} alt="Shop logo" className="size-full object-cover" />
                ) : (
                  <span aria-hidden>{emoji}</span>
                )}
              </span>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                aria-label="Change shop logo"
                className="bg-brand shadow-raised absolute -right-1.5 -bottom-1.5 flex size-8 items-center justify-center rounded-full text-white"
              >
                <Camera className="size-4" />
              </button>
            </span>
            <div className="min-w-0">
              <p className="text-label-md">Shop logo</p>
              <p className="text-ink-soft text-xs">A square photo works best. Without one we show {emoji}.</p>
              <div className="mt-1 flex gap-3">
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="text-brand text-label-sm h-8 underline underline-offset-2"
                >
                  Upload new photo
                </button>
                {logo.path && (
                  <button
                    type="button"
                    onClick={() => {
                      if (logo.path !== store.logoPath && logo.path) discardCatalogImage(logo.path);
                      setLogo({ path: null, url: null });
                      setDirty(true);
                    }}
                    className="text-ink-soft hover:text-danger text-label-sm flex h-8 items-center gap-1"
                  >
                    <Trash2 className="size-3.5" /> Remove
                  </button>
                )}
              </div>
              {logoError && <p className="text-danger text-xs">{logoError}</p>}
            </div>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                void pickLogo(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>

          {/* Banner colour */}
          <fieldset>
            <legend className="text-label-md mb-2">Banner colour</legend>
            <div className="flex flex-wrap gap-2">
              {STORE_THEMES.slice(0, THEME_COUNT).map((cls, i) => (
                <label
                  key={cls}
                  title={THEME_NAMES[i]}
                  className={cx(
                    "has-[:focus-visible]:ring-brand/40 flex size-11 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br ring-offset-2 has-[:focus-visible]:ring-3",
                    cls,
                    theme === i && "ring-brand ring-2",
                  )}
                >
                  <input
                    type="radio"
                    name="theme-choice"
                    checked={theme === i}
                    onChange={() => change(setTheme)(i)}
                    className="sr-only"
                    aria-label={THEME_NAMES[i]}
                  />
                  {theme === i && <Check className="text-ink size-5" />}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="flex flex-col gap-1.5">
            <span className="text-label-md">Shop name</span>
            <input
              name="name"
              required
              maxLength={80}
              value={name}
              onChange={(e) => change(setName)(e.target.value)}
              aria-invalid={Boolean(errors?.name)}
              className={controlClass}
            />
            <FieldError messages={errors?.name} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-label-md">Short description</span>
            <textarea
              name="tagline"
              rows={2}
              maxLength={160}
              value={tagline}
              onChange={(e) => change(setTagline)(e.target.value)}
              placeholder="e.g. Eggless cakes and brownies, baked fresh to order"
              className={cx(controlClass, "resize-none")}
            />
            <span className="text-ink-soft text-xs">
              Shown under your shop name. {160 - tagline.length} letters left.
            </span>
          </label>
        </Card>

        <Card icon={<Store />} title="About your shop">
          <label className="flex flex-col gap-1.5">
            <span className="text-label-md">
              Your story <span className="text-ink-soft font-normal">(optional)</span>
            </span>
            <textarea
              name="story"
              rows={4}
              maxLength={4000}
              value={story}
              onChange={(e) => change(setStory)(e.target.value)}
              placeholder="e.g. I bake in small batches from my home kitchen. Orders before 7 PM are delivered the same evening."
              className={cx(controlClass, "resize-none")}
            />
            <span className="text-ink-soft text-xs">Shown at the bottom of your shop as “From the shop”.</span>
          </label>
        </Card>

        <Card icon={<MessageCircle />} title="Orders">
          <AcceptingOrdersSwitch
            storeId={store.id}
            handle={store.handle}
            accepting={store.isAcceptingOrders}
            variant="card"
          />
          <label className="flex flex-col gap-1.5">
            <span className="text-label-md">WhatsApp number for orders</span>
            <span className="relative">
              <span className="text-label-lg pointer-events-none absolute top-1/2 left-4 -translate-y-1/2">+91</span>
              <input
                name="whatsapp"
                type="tel"
                inputMode="numeric"
                required
                value={whatsapp}
                onChange={(e) => change(setWhatsapp)(e.target.value)}
                aria-invalid={Boolean(errors?.whatsapp)}
                className={cx(controlClass, "pl-14 tracking-wide")}
              />
            </span>
            <FieldError messages={errors?.whatsapp} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-label-md">City / area</span>
              <input
                name="city"
                required
                maxLength={80}
                value={city}
                onChange={(e) => change(setCity)(e.target.value)}
                aria-invalid={Boolean(errors?.city)}
                className={controlClass}
              />
              <FieldError messages={errors?.city} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-label-md">What you sell</span>
              <select
                name="category"
                value={category}
                onChange={(e) => change(setCategory)(e.target.value)}
                className={cx(controlClass, "appearance-none")}
              >
                {STORE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.emoji} {c.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Card>
      </div>

      <div className="flex flex-col gap-4 lg:sticky lg:top-8 lg:col-span-5">
        {/* Live mini preview */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-label-sm text-ink-soft uppercase">Live preview</span>
            <span className="text-brand text-label-sm flex items-center gap-1">
              <span className="bg-brand size-2 animate-pulse rounded-full" /> Live
            </span>
          </div>
          <div className="border-line bg-surface shadow-card overflow-hidden rounded-2xl border">
            <div className={cx("flex h-16 items-end bg-gradient-to-br px-4", STORE_THEMES[theme])}>
              <span className="bg-surface shadow-raised flex size-14 translate-y-5 items-center justify-center overflow-hidden rounded-xl text-2xl">
                {logo.url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- preview
                  <img src={logo.url} alt="" className="size-full object-cover" />
                ) : (
                  emoji
                )}
              </span>
            </div>
            <div className="px-4 pt-7 pb-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-headline-sm truncate">{name || "Your shop name"}</span>
                <span
                  className={cx(
                    "text-label-sm shrink-0 rounded-full px-2 py-0.5",
                    store.isAcceptingOrders ? "bg-brand-soft text-brand-strong" : "bg-butter",
                  )}
                >
                  {store.isAcceptingOrders ? "Open" : "Paused"}
                </span>
              </div>
              <p className="text-ink-soft mt-0.5 line-clamp-2 text-sm">{tagline || "Your short description"}</p>
              <p className="text-ink-soft mt-1 text-xs">📍 {city}</p>
            </div>
          </div>
        </section>

        {/* Shop link (read-only so shared links keep working) */}
        <Card icon={<Link2 />} title="Shop link">
          <div className="bg-cream flex items-center gap-2 rounded-xl py-1.5 pr-1.5 pl-3.5">
            <span className="text-label-md min-w-0 flex-1 truncate">{url.replace(/^https?:\/\//, "")}</span>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                } catch {
                  window.prompt("Copy your shop link:", url);
                }
              }}
              className="bg-surface text-brand shadow-card text-label-md flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3"
            >
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="text-ink-soft text-xs">
            Your link stays the same so the links you&apos;ve already shared keep working.
          </p>
        </Card>

        {state?.ok === false && !errors && (
          <p className="bg-danger-soft text-danger rounded-xl p-3 text-sm font-medium" role="alert">
            {state.error}
          </p>
        )}

        <div className="border-line bg-paper/95 shadow-bar fixed inset-x-0 bottom-16 z-20 border-t px-4 py-3 backdrop-blur-md lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
          <div className="mx-auto max-w-md lg:max-w-none">
            <button className={buttonClass("primary", "lg", true)} disabled={pending || uploading}>
              {pending ? (
                "Saving…"
              ) : saved && savedOnce ? (
                <>
                  <CheckCircle2 className="size-5" /> Saved
                </>
              ) : (
                <>
                  <Check className="size-5" /> Save changes
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
