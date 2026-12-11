"use client";
import { Eye, EyeOff, Plus, Search, SearchX, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useOptimistic, useState, useTransition } from "react";
import { Chip } from "@/components/ui/chip";
import { discountPercent } from "@/components/ui/item-card";
import { cx } from "@/lib/cx";
import { formatINR } from "@/lib/money";
import { setProductInStock, setProductVisibility } from "../actions";
import { ProductVisual } from "./product-visual";

export type ManagedItem = {
  id: string;
  name: string;
  description: string | null;
  section: string | null;
  pricePaise: number;
  compareAtPaise: number | null;
  imagePath: string | null;
  visible: boolean;
  inStock: boolean;
  stock: number | null;
};

const ALL = "All";

/** Seller's catalogue: search, section chips, and per-item stock / visibility switches. */
export function ItemsManager({ items, fallbackEmoji }: { items: ManagedItem[]; fallbackEmoji: string }) {
  const [section, setSection] = useState(ALL);
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim().toLowerCase());

  const sections = [...new Set(items.map((i) => i.section).filter((s): s is string => !!s))];
  const visible = items.filter(
    (i) =>
      (section === ALL || i.section === section) &&
      (!q || i.name.toLowerCase().includes(q) || i.section?.toLowerCase().includes(q)),
  );

  return (
    <div className="flex flex-col gap-3">
      <label className="relative block">
        <span className="sr-only">Search items</span>
        <Search className="text-ink-soft pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search items by name or section…"
          className="border-line bg-surface placeholder:text-ink-soft/70 focus:border-brand focus:ring-brand/12 h-12 w-full rounded-xl border pr-10 pl-11 text-base outline-none focus:ring-3"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQuery("")}
            className="text-ink-soft absolute top-1/2 right-1 flex size-10 -translate-y-1/2 items-center justify-center"
          >
            <X className="size-4" />
          </button>
        )}
      </label>

      {sections.length > 0 && (
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
          {[ALL, ...sections].map((s) => (
            <Chip
              key={s}
              active={section === s}
              count={s === ALL ? items.length : items.filter((i) => i.section === s).length}
              onClick={() => setSection(s)}
            >
              {s}
            </Chip>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-center">
          <SearchX className="text-ink-soft size-10" />
          <p className="text-label-lg mt-2">{q ? `Nothing matches “${query}”` : "No items here yet"}</p>
        </div>
      ) : (
        <ul className="grid gap-2.5 lg:grid-cols-2 lg:gap-4">
          {visible.map((i) => (
            <ItemRow key={i.id} item={i} fallbackEmoji={fallbackEmoji} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ItemRow({ item, fallbackEmoji }: { item: ManagedItem; fallbackEmoji: string }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [state, setState] = useOptimistic({ visible: item.visible, inStock: item.inStock });
  const [error, setError] = useState(false);
  const off = discountPercent(item.pricePaise, item.compareAtPaise);
  const meta = [item.section, item.description].filter(Boolean).join(" · ");

  function run(next: Partial<typeof state>, fn: () => Promise<void>) {
    start(async () => {
      setState({ ...state, ...next });
      try {
        await fn();
        setError(false);
        router.refresh();
      } catch {
        setError(true); // optimistic value rolls back
      }
    });
  }

  return (
    <li
      className={cx(
        "border-line bg-surface shadow-card flex flex-col overflow-hidden rounded-2xl border",
        !state.visible && "opacity-75",
      )}
    >
      <div className="flex items-start gap-3 p-3">
        <ProductVisual
          name={item.name}
          imagePath={item.imagePath ?? undefined}
          width={200}
          fallbackEmoji={fallbackEmoji}
          className={cx("size-20 shrink-0 rounded-xl", !state.visible && "grayscale-[30%]")}
          emojiClassName="text-4xl"
        />
        <div className="min-w-0 flex-1">
          <h3 className="text-headline-sm truncate">{item.name}</h3>
          {meta && <p className="text-ink-soft truncate text-xs">{meta}</p>}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="text-price">{formatINR(item.pricePaise)}</span>
            {off > 0 && (
              <>
                <span className="text-ink-soft text-xs line-through">{formatINR(item.compareAtPaise!)}</span>
                <span className="bg-mint text-brand-strong text-label-sm rounded-md px-1.5 py-0.5">{off}% OFF</span>
              </>
            )}
            {!state.inStock && (
              <span className="bg-danger-soft text-danger text-label-sm rounded-full px-2 py-0.5">Sold out</span>
            )}
            {!state.visible && (
              <span className="bg-cream text-ink-soft text-label-sm flex items-center gap-1 rounded-full px-2 py-0.5">
                <EyeOff className="size-3" /> Hidden
              </span>
            )}
            {state.inStock && item.stock !== null && <span className="text-ink-soft text-xs">{item.stock} left</span>}
          </div>
        </div>
      </div>

      <div className="bg-cream/60 flex items-center justify-between gap-2 px-3 py-2">
        <button
          type="button"
          role="switch"
          aria-checked={state.inStock}
          onClick={() => run({ inStock: !state.inStock }, () => setProductInStock(item.id, !state.inStock))}
          className="flex h-11 items-center gap-2 pr-2"
        >
          <span
            className={cx(
              "flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors",
              state.inStock ? "bg-brand justify-end" : "bg-line justify-start",
            )}
          >
            <span className="bg-surface size-5 rounded-full shadow-sm" />
          </span>
          <span className={cx("text-label-md", state.inStock ? "text-brand" : "text-ink-soft")}>
            {state.inStock ? "In stock" : "Sold out"}
          </span>
        </button>
        <div className="flex items-center gap-2">
          {error && <span className="text-danger text-xs">Couldn&apos;t save</span>}
          <button
            type="button"
            onClick={() => run({ visible: !state.visible }, () => setProductVisibility(item.id, !state.visible))}
            aria-pressed={!state.visible}
            className={cx(
              "text-label-md flex h-11 items-center gap-1.5 rounded-full px-3.5 transition-colors",
              state.visible ? "bg-surface text-brand shadow-card" : "bg-brand text-white",
            )}
          >
            {state.visible ? (
              <>
                <Eye className="size-4" /> Showing
              </>
            ) : (
              <>
                <Eye className="size-4" /> Unhide
              </>
            )}
          </button>
        </div>
      </div>
    </li>
  );
}

/** Floating "Add item" button for phones. */
export function AddItemFab() {
  return (
    <Link
      href="/dashboard/items/new"
      className="bg-brand hover:bg-brand-strong text-label-lg fixed right-4 bottom-20 z-20 flex h-14 items-center gap-2 rounded-full px-5 text-white shadow-[0_8px_24px_rgba(17,82,50,0.35)] transition active:scale-95 lg:hidden"
    >
      <Plus className="size-6" /> Add item
    </Link>
  );
}
