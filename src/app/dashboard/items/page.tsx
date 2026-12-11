import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { AddItemFab, ItemsManager, type ManagedItem } from "@/modules/products/components/items-manager";
import { listMyProducts } from "@/modules/products/queries";
import { getMyStore } from "@/modules/stores/queries";
import { storeCategory } from "@/modules/stores/schemas";

export const metadata: Metadata = { title: "Items" };

export default function ItemsPage() {
  return (
    <>
      <Suspense fallback={<ItemsSkeleton />}>
        <Items />
      </Suspense>
      <AddItemFab />
    </>
  );
}

async function Items() {
  await connection(); // reads the session
  const store = await getMyStore();
  if (!store) redirect("/onboarding");
  const products = await listMyProducts(store.id);

  const items: ManagedItem[] = products.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    section: p.section,
    pricePaise: p.price_paise,
    compareAtPaise: p.compare_at_paise,
    imagePath: p.image_paths[0] ?? null,
    visible: p.is_visible,
    inStock: p.stock === null || p.stock > 0,
    stock: p.stock,
  }));
  const inStock = items.filter((i) => i.inStock).length;
  const hidden = items.filter((i) => !i.visible).length;

  return (
    <div className="flex flex-col gap-4 pb-16 lg:gap-6 lg:pb-0">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-headline-xl lg:text-headline-lg text-[1.5rem] leading-8">
            Items <span className="text-ink-soft text-headline-sm font-normal">({items.length})</span>
          </h1>
          <p className="text-ink-soft text-sm">Prices, stock and what shows in {store.name}.</p>
        </div>
        <div className="flex items-center gap-3">
          {items.length > 0 && (
            <span className="bg-cream text-ink-soft text-label-sm inline-flex items-center gap-1.5 rounded-full px-2.5 py-1">
              <span className="bg-brand size-1.5 rounded-full" />
              {inStock} in stock · {hidden} hidden
            </span>
          )}
          <span className="hidden lg:block">
            <Link href="/dashboard/items/new" className={buttonClass("primary", "md")}>
              <Plus className="size-5" /> Add item
            </Link>
          </span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="border-line bg-surface shadow-card rounded-card flex flex-col items-center gap-3 border p-8 text-center">
          <span className="bg-peach flex size-16 items-center justify-center rounded-2xl text-3xl">
            {storeCategory(store.category).emoji}
          </span>
          <h2 className="text-headline-sm">Add your first item</h2>
          <p className="text-ink-soft max-w-xs text-sm">A name, a price and a photo is all it takes.</p>
          <Link href="/dashboard/items/new" className={buttonClass("primary", "md")}>
            <Plus className="size-5" /> Add item
          </Link>
        </div>
      ) : (
        <ItemsManager items={items} fallbackEmoji={storeCategory(store.category).emoji} />
      )}
    </div>
  );
}

function ItemsSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-3" aria-busy="true" aria-label="Loading items">
      <div className="bg-line/60 h-8 w-40 rounded-lg" />
      <div className="bg-line/50 h-12 rounded-xl" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="bg-line/40 h-36 rounded-2xl" />
      ))}
    </div>
  );
}
