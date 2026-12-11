"use client";
import { Search, SearchX } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { Chip } from "@/components/ui/chip";
import { ItemCard } from "@/components/ui/item-card";
import { AddToCartButton } from "@/modules/orders/components/add-to-cart-button";
import type { PublicProduct } from "../queries";
import { ProductVisual } from "./product-visual";

const ALL = "All";

/**
 * Storefront product grid with a search box and section chips.
 * Filtering is client-side: catalogues are capped at 200 items, so this stays instant.
 */
export function Catalog({
  products,
  storeHandle,
  fallbackEmoji,
}: {
  products: PublicProduct[];
  storeHandle: string;
  fallbackEmoji: string;
}) {
  const [section, setSection] = useState(ALL);
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim().toLowerCase());

  const sections = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) if (p.section) counts.set(p.section, (counts.get(p.section) ?? 0) + 1);
    return [...counts.entries()];
  }, [products]);

  const visible = products.filter(
    (p) =>
      (section === ALL || p.section === section) &&
      (!q || p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q)),
  );

  // Group by section only when showing everything, so long menus read like a menu card.
  const groups: [string | null, PublicProduct[]][] =
    section === ALL && !q && sections.length > 1
      ? [
          ...sections.map(([name]) => [name, visible.filter((p) => p.section === name)] as [string, PublicProduct[]]),
          [null, visible.filter((p) => !p.section)],
        ]
      : [[null, visible]];

  const showSearch = products.length > 8;
  const showChips = sections.length > 1;

  return (
    <div>
      {(showSearch || showChips) && (
        <div className="bg-paper/95 sticky top-16 z-30 -mx-4 px-4 pt-3 pb-2 backdrop-blur-md lg:mx-0 lg:px-0 lg:pt-4">
          <div className="lg:border-line lg:bg-surface lg:shadow-card flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-3 lg:rounded-2xl lg:border lg:p-3">
            {showSearch && (
              <label className="relative block lg:w-72 lg:shrink-0">
                <span className="sr-only">Search this shop</span>
                <Search className="text-ink-soft pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search ${products.length} items…`}
                  className="border-line bg-surface placeholder:text-ink-soft/70 focus:border-brand focus:ring-brand/12 lg:bg-cream h-11 w-full rounded-xl border pr-4 pl-11 text-base outline-none focus:ring-3 lg:border-transparent"
                />
              </label>
            )}
            {showChips && (
              <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:px-0" role="toolbar">
                {[[ALL, products.length] as const, ...sections].map(([name, count]) => (
                  <Chip key={name} active={section === name} count={count} onClick={() => setSection(name)}>
                    {name}
                  </Chip>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {visible.length === 0 && (
        <div className="rounded-card border-line bg-surface mt-6 flex flex-col items-center border p-8 text-center">
          <SearchX className="text-ink-soft size-10" />
          <p className="text-headline-sm mt-3">Nothing matches &ldquo;{query}&rdquo;</p>
          <button onClick={() => setQuery("")} className="text-brand mt-2 h-11 font-semibold underline">
            Show all items
          </button>
        </div>
      )}

      {groups.map(([name, items]) =>
        items.length === 0 ? null : (
          <section key={name ?? "_"} className="mt-5 lg:mt-6">
            {name && (
              <h2 className="text-headline-md mb-3 flex items-baseline gap-2">
                {name} <span className="text-ink-soft text-sm font-semibold">{items.length}</span>
              </h2>
            )}
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
              {items.map((p) => (
                <ItemCard
                  key={p.id}
                  name={p.name}
                  description={p.description}
                  pricePaise={p.pricePaise}
                  compareAtPaise={p.compareAtPaise}
                  soldOut={!p.inStock}
                  href={`/${storeHandle}/p/${p.slug}`}
                  media={
                    <ProductVisual
                      name={p.name}
                      imagePath={p.imagePaths[0]}
                      fallbackEmoji={fallbackEmoji}
                      className="size-full"
                      emojiClassName="text-5xl sm:text-6xl"
                    />
                  }
                  action={
                    <AddToCartButton
                      productId={p.id}
                      name={p.name}
                      pricePaise={p.pricePaise}
                      disabled={!p.inStock}
                      block
                    />
                  }
                />
              ))}
            </ul>
          </section>
        ),
      )}
    </div>
  );
}
