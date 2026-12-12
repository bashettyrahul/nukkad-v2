import { ChefHat, PauseCircle } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { formatINR } from "@/lib/money";
import { formatPhone } from "@/lib/phone";
import type { OrderStatus } from "@/lib/supabase/database.types";
import { timeAgo } from "@/lib/time";
import { whatsappLink } from "@/modules/messaging/whatsapp";
import { OrdersBoard, type BoardOrder } from "@/modules/orders/components/orders-board";
import { listStoreOrders } from "@/modules/orders/queries";
import { ORDER_STAGES, orderStage } from "@/modules/orders/schemas";
import { getMyStore } from "@/modules/stores/queries";
import { storeCategory } from "@/modules/stores/schemas";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage({ searchParams }: PageProps<"/dashboard/orders">) {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

async function Orders({ searchParams }: { searchParams: PageProps<"/dashboard/orders">["searchParams"] }) {
  await connection(); // reads the session and "now"
  const [store, sp] = await Promise.all([getMyStore(), searchParams]);
  if (!store) redirect("/onboarding");
  const orders = await listStoreOrders(store.id, 200);
  const now = new Date();

  const rows: BoardOrder[] = orders.map((o) => ({
    id: o.id,
    code: o.short_code,
    status: orderStage(o),
    totalPaise: o.total_paise,
    when: timeAgo(o.created_at, now),
    customer: o.customers?.name ?? "Customer",
    phone: o.customers?.phone_e164 ? formatPhone(o.customers.phone_e164) : null,
    area: [o.customers?.area, o.customers?.city].filter(Boolean).join(", ") || null,
    items: o.order_items.map((i) => `${i.quantity}× ${i.product_name}`).join(", "),
    quantity: o.order_items.reduce((n, i) => n + i.quantity, 0),
    firstItem: o.order_items[0]?.product_name ?? "Order",
    note: o.buyer_note,
    whatsappHref: o.customers?.phone_e164
      ? whatsappLink(
          o.customers.phone_e164,
          `Hi ${o.customers.name}, about your order #${o.short_code} from ${store.name}:`,
        )
      : null,
  }));

  const pending = rows.filter((o) => o.status === "pending");
  const pendingValue = pending.reduce((n, o) => n + o.totalPaise, 0);
  const requested = typeof sp.status === "string" ? sp.status : "";
  const initialTab = (ORDER_STAGES as readonly string[]).includes(requested)
    ? (requested as OrderStatus)
    : pending.length > 0
      ? "pending"
      : "all";

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <div className="hidden lg:block">
        <h1 className="text-headline-lg">Orders</h1>
        <p className="text-ink-soft">Every order your customers sent on WhatsApp.</p>
      </div>

      {/* Status banner */}
      <section className="bg-cream flex items-center justify-between gap-3 rounded-2xl p-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="bg-surface flex size-10 shrink-0 items-center justify-center rounded-full">
            {store.is_accepting_orders ? (
              <ChefHat className="text-brand size-5" />
            ) : (
              <PauseCircle className="text-accent size-5" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-label-lg flex items-center gap-1.5">
              {store.is_accepting_orders ? "Taking orders" : "Shop paused"}
              {store.is_accepting_orders && <span className="bg-brand size-2 animate-pulse rounded-full" />}
            </p>
            <p className="text-ink-soft truncate text-xs">
              {pending.length > 0
                ? `${pending.length} new order${pending.length === 1 ? "" : "s"} waiting`
                : "No new orders waiting"}
            </p>
          </div>
        </div>
        {pendingValue > 0 && (
          <span className="bg-surface text-brand text-label-md shadow-card shrink-0 rounded-full px-3 py-1">
            {formatINR(pendingValue)} to confirm
          </span>
        )}
      </section>

      <OrdersBoard orders={rows} initialTab={initialTab} fallbackEmoji={storeCategory(store.category).emoji} />
    </div>
  );
}

function OrdersSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-4" aria-busy="true" aria-label="Loading orders">
      <div className="bg-line/50 h-16 rounded-2xl" />
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-line/50 h-11 w-24 rounded-full" />
        ))}
      </div>
      {[0, 1].map((i) => (
        <div key={i} className="bg-line/40 rounded-card h-64" />
      ))}
    </div>
  );
}
