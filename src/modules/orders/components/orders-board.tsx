"use client";
import { ChevronRight, Cookie, MapPin, NotebookPen, Search, X } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { cx } from "@/lib/cx";
import { formatINR } from "@/lib/money";
import type { OrderStatus } from "@/lib/supabase/database.types";
import { ProductVisual } from "@/modules/products/components/product-visual";
import { WhatsAppIcon } from "./checkout-bar";
import { NEXT_STEP, OrderStatusPill } from "./order-status";
import { SetStatusButton } from "./set-status-button";

export type BoardOrder = {
  id: string;
  code: string;
  status: OrderStatus;
  totalPaise: number;
  when: string;
  customer: string;
  phone: string | null;
  area: string | null;
  items: string;
  quantity: number;
  firstItem: string;
  note: string | null;
  whatsappHref: string | null;
};

type Tab = OrderStatus | "all";
const TABS: { id: Tab; label: string }[] = [
  { id: "pending", label: "New" },
  { id: "confirmed", label: "Confirmed" },
  { id: "paid", label: "Paid" },
  { id: "fulfilled", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
  { id: "all", label: "All" },
];

const EMPTY: Record<Tab, string> = {
  pending: "You're all caught up on new orders!",
  confirmed: "No confirmed orders waiting for payment.",
  paid: "No paid orders waiting to be delivered.",
  fulfilled: "No delivered orders yet.",
  cancelled: "No cancelled orders.",
  all: "No orders yet.",
};

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?"
  );
}

/** Status tabs + search over the seller's recent orders. Filtering is instant, on the client. */
export function OrdersBoard({
  orders,
  initialTab,
  fallbackEmoji,
}: {
  orders: BoardOrder[];
  initialTab: Tab;
  fallbackEmoji: string;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim().toLowerCase());
  const digits = q.replace(/\D/g, "");

  const count = (t: Tab) => (t === "all" ? orders.length : orders.filter((o) => o.status === t).length);
  const visible = orders.filter(
    (o) =>
      (tab === "all" || o.status === tab) &&
      (!q ||
        o.customer.toLowerCase().includes(q) ||
        o.code.toLowerCase().includes(q.replace(/^#/, "")) ||
        (digits.length >= 3 && o.phone?.replace(/\D/g, "").includes(digits))),
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="lg:border-line lg:bg-surface lg:shadow-card flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:rounded-2xl lg:border lg:p-3">
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:px-0" role="tablist">
          {TABS.map((t) => {
            const n = count(t.id);
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={cx(
                  "text-label-md flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 transition-colors",
                  active ? "bg-brand text-white" : "border-line bg-surface text-ink-soft hover:text-ink border",
                )}
              >
                {t.label}
                {n > 0 && (
                  <span
                    className={cx(
                      "rounded-full px-1.5 py-0.5 text-[11px]",
                      active ? "bg-white/20" : "bg-cream text-ink-soft",
                    )}
                  >
                    {n}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <label className="relative block lg:w-80">
          <span className="sr-only">Search orders</span>
          <Search className="text-ink-soft pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, phone, order #"
            className="border-line bg-surface placeholder:text-ink-soft/70 focus:border-brand focus:ring-brand/12 lg:bg-cream h-12 w-full rounded-xl border pr-10 pl-11 text-base outline-none focus:ring-3 lg:h-11 lg:border-transparent"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="text-ink-soft hover:text-ink absolute top-1/2 right-1 flex size-10 -translate-y-1/2 items-center justify-center"
            >
              <X className="size-4" />
            </button>
          )}
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-center">
          <span className="bg-peach flex size-12 items-center justify-center rounded-full">
            <Cookie className="text-accent size-6" />
          </span>
          <p className="text-label-lg mt-3">{q ? `Nothing matches “${query}”` : EMPTY[tab]}</p>
          {tab === "pending" && !q && <p className="text-ink-soft text-sm">New orders from WhatsApp land here.</p>}
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2 lg:gap-4 2xl:grid-cols-3">
          {visible.map((o) => (
            <OrderListCard key={o.id} o={o} fallbackEmoji={fallbackEmoji} />
          ))}
        </ul>
      )}
    </div>
  );
}

function OrderListCard({ o, fallbackEmoji }: { o: BoardOrder; fallbackEmoji: string }) {
  const next = NEXT_STEP[o.status];
  const href = `/dashboard/orders/${o.id}`;
  return (
    <li
      className={cx(
        "border-line bg-surface shadow-card rounded-card relative flex flex-col gap-3 overflow-hidden border p-4",
        o.status === "cancelled" && "opacity-70",
      )}
    >
      {o.status === "pending" && <span className="bg-brand absolute inset-x-0 top-0 h-1" aria-hidden />}
      <div className="flex items-center justify-between gap-2">
        <Link href={href} className="flex items-center gap-1.5">
          <span className="text-label-lg">#{o.code}</span>
          <span className="text-ink-soft text-xs">· {o.when}</span>
        </Link>
        <OrderStatusPill status={o.status} />
      </div>

      <Link href={href} className="bg-cream/70 hover:bg-cream flex items-center gap-3 rounded-xl p-2.5">
        <span className="bg-peach text-brand-strong text-label-md flex size-9 shrink-0 items-center justify-center rounded-full">
          {initials(o.customer)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="text-label-md block truncate">{o.customer}</span>
          {o.area && (
            <span className="text-ink-soft flex items-center gap-1 truncate text-xs">
              <MapPin className="text-accent size-3.5 shrink-0" /> {o.area}
            </span>
          )}
        </span>
        <ChevronRight className="text-ink-soft size-5 shrink-0" />
      </Link>

      <div className="flex items-center gap-3">
        <ProductVisual
          name={o.firstItem}
          fallbackEmoji={fallbackEmoji}
          className="size-14 shrink-0 rounded-xl"
          emojiClassName="text-2xl"
        />
        <div className="min-w-0 flex-1">
          <p className="text-label-md line-clamp-2">{o.items}</p>
          <span className="bg-cream text-ink-soft text-label-sm mt-1 inline-block rounded-md px-1.5 py-0.5">
            {o.quantity} item{o.quantity === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {o.note && (
        <p className="bg-butter/70 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs italic">
          <NotebookPen className="text-accent size-4 shrink-0" />
          <span className="truncate">“{o.note}”</span>
        </p>
      )}

      <div className="border-line flex items-center justify-between border-t pt-3">
        <span className="text-ink-soft text-xs">Total</span>
        <span className="text-headline-md">{formatINR(o.totalPaise)}</span>
      </div>

      <div className={cx("grid gap-2", next && o.whatsappHref ? "grid-cols-2" : "grid-cols-1")}>
        {o.whatsappHref && (
          <a
            href={o.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-cream text-ink hover:bg-line/60 text-label-md flex h-12 items-center justify-center gap-1.5 rounded-xl"
          >
            <WhatsAppIcon className="text-brand size-[18px]" /> WhatsApp
          </a>
        )}
        {next && (
          <SetStatusButton orderId={o.id} status={next.status} className="h-12">
            {next.label}
          </SetStatusButton>
        )}
      </div>
    </li>
  );
}
