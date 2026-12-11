"use client";
import { ArrowRight, MapPin, MessageSquareQuote } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Chip } from "@/components/ui/chip";
import { formatINR } from "@/lib/money";
import type { OrderStatus } from "@/lib/supabase/database.types";
import { WhatsAppIcon } from "./checkout-bar";
import { ConfirmOrderButton } from "./confirm-order-button";
import { OrderStatusPill } from "./order-status";

/** Plain, serialisable order row prepared on the server. */
export type OrderRow = {
  id: string;
  code: string;
  status: OrderStatus;
  totalPaise: number;
  when: string;
  customer: string;
  area: string | null;
  items: string;
  note: string | null;
  whatsappHref: string | null;
};

const FILTERS: { id: "all" | OrderStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "New" },
  { id: "confirmed", label: "Confirmed" },
  { id: "paid", label: "Paid" },
];

function WhatsAppButton({ href, compact }: { href: string; compact?: boolean }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Message on WhatsApp"
      className={
        compact
          ? "bg-mint text-brand-strong hover:bg-mint-strong flex size-9 shrink-0 items-center justify-center rounded-full"
          : "bg-cream text-brand text-label-md hover:bg-line/60 flex h-12 shrink-0 items-center gap-1.5 rounded-xl px-3.5"
      }
    >
      <WhatsAppIcon className={compact ? "size-[18px]" : "size-[18px]"} />
      {!compact && "WhatsApp"}
    </a>
  );
}

/** Phone: stacked cards of new orders. Desktop: filterable table of recent orders. */
export function IncomingOrders({ orders, totalCount }: { orders: OrderRow[]; totalCount: number }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const visible = filter === "all" ? orders : orders.filter((o) => o.status === filter);
  const newOrders = orders.filter((o) => o.status === "pending");

  return (
    <>
      {/* Phone */}
      <section className="flex flex-col gap-3 lg:hidden" id="new-orders">
        <div className="flex items-center justify-between">
          <h2 className="text-headline-md">New orders</h2>
          {newOrders.length > 0 && (
            <span className="bg-brand-soft text-brand-strong text-label-sm rounded-full px-2.5 py-1">
              {newOrders.length} to confirm
            </span>
          )}
        </div>
        {newOrders.length === 0 ? (
          <p className="border-line bg-surface text-ink-soft rounded-card border p-4 text-sm">
            You&apos;re all caught up. New orders will show up here.
          </p>
        ) : (
          newOrders.slice(0, 5).map((o) => (
            <article
              key={o.id}
              className="border-line bg-surface shadow-card rounded-card flex flex-col gap-2 border p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <Link href={`/dashboard/orders/${o.id}`} className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="text-label-md">#{o.code}</span>
                    <span className="text-ink-soft text-xs">{o.when}</span>
                  </span>
                  <span className="text-label-lg mt-0.5 block truncate">
                    {o.customer}
                    {o.area && <span className="text-ink-soft font-normal"> · {o.area}</span>}
                  </span>
                </Link>
                <OrderStatusPill status={o.status} />
              </div>
              <p className="text-ink-soft text-sm">{o.items}</p>
              {o.note && <p className="text-accent text-xs italic">“{o.note}”</p>}
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-price">{formatINR(o.totalPaise)}</span>
                <div className="flex items-center gap-2">
                  {o.whatsappHref && <WhatsAppButton href={o.whatsappHref} />}
                  <ConfirmOrderButton orderId={o.id} />
                </div>
              </div>
            </article>
          ))
        )}
        {totalCount > 0 && (
          <Link
            href="/dashboard/orders"
            className="text-brand text-label-lg flex h-11 items-center justify-center gap-1"
          >
            See all orders <ArrowRight className="size-4" />
          </Link>
        )}
      </section>

      {/* Desktop */}
      <section className="border-line bg-surface shadow-card rounded-card hidden flex-col gap-4 border p-5 lg:flex">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <h2 className="text-headline-sm">Recent orders</h2>
            {newOrders.length > 0 && (
              <span className="bg-brand text-label-sm rounded-full px-2 py-0.5 text-white">{newOrders.length} new</span>
            )}
          </div>
          <div className="flex gap-1">
            {FILTERS.map((f) => (
              <Chip
                key={f.id}
                active={filter === f.id}
                count={f.id === "all" ? orders.length : orders.filter((o) => o.status === f.id).length}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </Chip>
            ))}
          </div>
        </div>
        {visible.length === 0 ? (
          <p className="text-ink-soft py-8 text-center text-sm">No orders here.</p>
        ) : (
          <div className="-mx-1 overflow-x-auto px-1">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-cream text-ink-soft text-label-sm uppercase">
                  <th className="rounded-l-xl px-3 py-2.5">Order</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Items &amp; note</th>
                  <th className="px-3 py-2.5">Total</th>
                  <th className="rounded-r-xl px-3 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((o) => (
                  <tr key={o.id} className="border-line hover:bg-cream/50 border-b last:border-0">
                    <td className="px-3 py-3.5 align-middle">
                      <Link href={`/dashboard/orders/${o.id}`} className="text-label-md hover:text-brand block">
                        #{o.code}
                      </Link>
                      <span className="text-ink-soft text-xs whitespace-nowrap">{o.when}</span>
                    </td>
                    <td className="px-3 py-3.5 align-middle">
                      <span className="text-label-md block whitespace-nowrap">{o.customer}</span>
                      {o.area && (
                        <span className="text-ink-soft flex items-center gap-0.5 text-xs">
                          <MapPin className="size-3" />
                          {o.area}
                        </span>
                      )}
                    </td>
                    <td className="max-w-64 px-3 py-3.5 align-middle">
                      <span className="line-clamp-2">{o.items}</span>
                      {o.note && (
                        <span className="text-accent mt-0.5 flex items-center gap-1 text-xs italic">
                          <MessageSquareQuote className="size-3 shrink-0" />
                          <span className="truncate">“{o.note}”</span>
                        </span>
                      )}
                    </td>
                    <td className="text-headline-sm px-3 py-3.5 align-middle whitespace-nowrap">
                      {formatINR(o.totalPaise)}
                    </td>
                    <td className="px-3 py-3.5 align-middle">
                      <div className="flex items-center justify-end gap-1.5">
                        {o.status === "pending" ? (
                          <ConfirmOrderButton orderId={o.id} size="sm" />
                        ) : (
                          <OrderStatusPill status={o.status} />
                        )}
                        {o.whatsappHref && <WhatsAppButton href={o.whatsappHref} compact />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="text-ink-soft flex items-center justify-between pt-1 text-xs">
          <span>
            Showing {visible.length} most recent of {totalCount} order{totalCount === 1 ? "" : "s"} (30 days)
          </span>
          <Link href="/dashboard/orders" className="text-brand text-label-md flex items-center gap-1 hover:underline">
            View all orders <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
