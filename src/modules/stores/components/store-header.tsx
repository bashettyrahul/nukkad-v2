import { ArrowLeft, MapPin, MessageCircle, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { ShareButton } from "@/components/ui/share-button";
import { catalogImageUrl } from "@/lib/storage";
import { whatsappLink } from "@/modules/messaging/whatsapp";
import type { PublicStore } from "../queries";
import { storeCategory } from "../schemas";

/** Hero backdrops, picked by `stores.theme` (0–15). Soft pastel gradients from the design system. */
export const STORE_THEMES = [
  "from-peach via-butter to-peach-strong",
  "from-mint via-butter to-mint-strong",
  "from-rose via-peach to-rose-strong",
  "from-butter via-peach to-butter-strong",
  "from-mint via-mint to-peach",
  "from-rose via-butter to-peach-strong",
  "from-butter via-mint to-mint-strong",
  "from-peach via-rose to-butter-strong",
] as const;

export const storeTheme = (theme: number) => STORE_THEMES[theme % STORE_THEMES.length];

function StoreAvatar({ store, size }: { store: PublicStore; size: "sm" | "lg" }) {
  const cat = storeCategory(store.category);
  const box = size === "lg" ? "size-20 rounded-2xl p-1 text-4xl lg:size-28 lg:text-5xl" : "size-9 rounded-xl text-lg";
  return (
    <span className={`bg-surface shadow-raised flex shrink-0 items-center justify-center ${box}`}>
      {store.logoPath ? (
        // eslint-disable-next-line @next/next/no-img-element -- Supabase renders resized images
        <img
          src={catalogImageUrl(store.logoPath, size === "lg" ? 240 : 80)}
          alt=""
          className="size-full rounded-[inherit] object-cover"
        />
      ) : (
        <span aria-hidden>{cat.emoji}</span>
      )}
    </span>
  );
}

/** Sticky top bar: shop identity on the left, share on the right. */
export function StoreTopBar({ store }: { store: PublicStore }) {
  return (
    <header className="bg-paper/85 sticky top-0 z-40 pt-[env(safe-area-inset-top)] shadow-[0_1px_8px_rgba(46,107,72,0.06)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 lg:px-8">
        <Link href={`/${store.handle}`} className="flex min-w-0 items-center gap-2.5">
          <StoreAvatar store={store} size="sm" />
          <span className="flex min-w-0 flex-col">
            <span className="text-label-lg text-ink truncate">{store.name}</span>
            <span className="text-ink-soft truncate text-xs">
              <span className="bg-brand-soft text-brand-strong text-label-sm rounded-full px-1.5 py-0.5">nukkad</span>/
              {store.handle}
            </span>
          </span>
        </Link>
        <span className="lg:hidden">
          <ShareButton title={store.name} label="Share shop" showLabel={false} />
        </span>
        <span className="hidden lg:block">
          <ShareButton title={store.name} label="Share shop" />
        </span>
      </div>
    </header>
  );
}

/** Shop hero: a centred pastel card on phones, a full-width band with actions on the right on desktop. */
export function StoreHero({ store, productCount }: { store: PublicStore; productCount: number }) {
  const cat = storeCategory(store.category);
  const chat = whatsappLink(store.whatsappE164, `Hi ${store.name}! I found your shop on Nukkad.`);

  return (
    <section className="px-4 pt-3 lg:px-0 lg:pt-0">
      <div
        className={`rounded-card relative overflow-hidden bg-gradient-to-br px-4 pt-6 pb-5 lg:rounded-none lg:px-0 lg:py-10 ${storeTheme(store.theme)}`}
      >
        <div className="bg-mint-strong/40 pointer-events-none absolute -top-10 -right-10 size-40 rounded-full blur-2xl" />
        <div className="relative mx-auto flex max-w-7xl flex-col items-center text-center lg:flex-row lg:items-center lg:gap-7 lg:px-8 lg:text-left">
          <StoreAvatar store={store} size="lg" />

          <div className="mt-3 flex min-w-0 flex-1 flex-col items-center lg:mt-0 lg:items-start">
            <span
              className={`text-label-sm mb-2 hidden items-center gap-1.5 rounded-full px-2.5 py-1 lg:inline-flex ${
                store.isAcceptingOrders ? "bg-brand-soft text-brand-strong" : "bg-butter text-ink"
              }`}
            >
              <span
                className={`size-2 rounded-full ${store.isAcceptingOrders ? "bg-brand animate-pulse" : "bg-accent"}`}
              />
              {store.isAcceptingOrders ? "Taking orders today" : "Not taking orders right now"}
            </span>
            <h1 className="text-headline-xl text-ink lg:text-headline-xl text-[1.75rem] leading-tight">{store.name}</h1>
            {store.tagline && (
              <p className="text-ink-soft mt-1.5 max-w-xl text-sm leading-snug lg:text-base">{store.tagline}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 lg:justify-start">
              <MetaTag icon={<MapPin className="text-accent size-3.5" />}>{store.city}</MetaTag>
              <MetaTag icon={<span aria-hidden>{cat.emoji}</span>}>{cat.label}</MetaTag>
              <MetaTag icon={<ShoppingBag className="text-brand size-3.5" />}>
                {productCount} item{productCount === 1 ? "" : "s"}
              </MetaTag>
            </div>
          </div>

          <div className="mt-4 flex w-full max-w-xs items-center gap-2 lg:mt-0 lg:w-auto lg:max-w-none">
            <a
              href={chat}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-surface text-brand shadow-card hover:bg-cream text-label-lg flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-4 transition active:scale-95 lg:flex-none"
            >
              <MessageCircle className="size-[18px]" /> Chat with shop
            </a>
            <span className="lg:hidden">
              <ShareButton
                title={store.name}
                label="Share shop"
                showLabel={false}
                className="shadow-card border-transparent"
              />
            </span>
          </div>
        </div>
      </div>
      {!store.isAcceptingOrders && (
        <p className="bg-butter text-ink mt-3 rounded-2xl px-4 py-3 text-sm font-medium lg:hidden">
          This shop is not taking orders right now. You can still look around.
        </p>
      )}
    </section>
  );
}

function MetaTag({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="bg-surface/80 text-ink text-label-md shadow-card inline-flex h-7 items-center gap-1 rounded-full px-2.5">
      {icon}
      {children}
    </span>
  );
}

/** @deprecated kept for the landing page; use StoreTopBar + StoreHero. */
export function StoreHeader({ store, productCount }: { store: PublicStore; productCount: number }) {
  return <StoreHero store={store} productCount={productCount} />;
}

/** Small back link to the store, for product pages. */
export function StoreBackLink({ store }: { store: Pick<PublicStore, "handle" | "name"> }) {
  return (
    <Link
      href={`/${store.handle}`}
      className="border-line bg-surface text-label-lg hover:bg-cream inline-flex h-11 items-center gap-2 rounded-xl border px-3.5"
    >
      <ArrowLeft className="size-4" /> Back to {store.name}
    </Link>
  );
}
