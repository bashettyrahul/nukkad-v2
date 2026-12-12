import { ArrowRight, CalendarDays, Flame, IndianRupee, QrCode, ReceiptText, Store, Trophy } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { DismissibleTip } from "@/components/ui/dismissible-tip";
import { StatCard } from "@/components/ui/stat-card";
import { cx } from "@/lib/cx";
import { publicEnv } from "@/lib/env";
import { formatINR } from "@/lib/money";
import { greetingIST, startOfDayIST, timeAgo } from "@/lib/time";
import { whatsappLink } from "@/modules/messaging/whatsapp";
import { WhatsAppIcon } from "@/modules/orders/components/checkout-bar";
import { IncomingOrders, type OrderRow } from "@/modules/orders/components/incoming-orders";
import { getStoreStats, listStoreOrders } from "@/modules/orders/queries";
import { orderStage } from "@/modules/orders/schemas";
import { ProductVisual } from "@/modules/products/components/product-visual";
import { listMyProducts } from "@/modules/products/queries";
import { AcceptingOrdersSwitch } from "@/modules/stores/components/accepting-orders-switch";
import { ShopLinkBar } from "@/modules/stores/components/shop-link-bar";
import { getMyStore } from "@/modules/stores/queries";
import { storeCategory } from "@/modules/stores/schemas";

export default function DashboardPage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <Overview />
    </Suspense>
  );
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Sales count confirmed/paid/delivered orders only, so say how many are still waiting. */
function salesNote(s: { orders: number; pending: number }) {
  const n = `${s.orders} order${s.orders === 1 ? "" : "s"}`;
  return s.pending > 0 ? `${n} · ${s.pending} not confirmed yet` : n;
}

async function Overview() {
  await connection(); // reads the session and "now"
  const store = await getMyStore();
  if (!store) redirect("/onboarding");

  const now = new Date();
  const weekStart = new Date(now.getTime() - WEEK_MS);
  const [month, today, week, orders, products] = await Promise.all([
    getStoreStats(store.id),
    getStoreStats(store.id, startOfDayIST(now)),
    getStoreStats(store.id, weekStart),
    listStoreOrders(store.id, 100),
    listMyProducts(store.id),
  ]);

  const url = `${publicEnv.NEXT_PUBLIC_SITE_URL}/${store.handle}`;
  const cat = storeCategory(store.category);

  const rows: OrderRow[] = orders.slice(0, 8).map((o) => ({
    id: o.id,
    code: o.short_code,
    status: orderStage(o),
    totalPaise: o.total_paise,
    when: timeAgo(o.created_at, now),
    customer: o.customers?.name ?? "Customer",
    area: o.customers?.area || null,
    items: o.order_items.map((i) => `${i.quantity}× ${i.product_name}`).join(", "),
    note: o.buyer_note,
    whatsappHref: o.customers?.phone_e164
      ? whatsappLink(
          o.customers.phone_e164,
          `Hi ${o.customers.name}, about your order #${o.short_code} from ${store.name}:`,
        )
      : null,
  }));

  // Top sellers this week, from real order lines.
  const sellers = new Map<string, { qty: number; revenue: number }>();
  for (const o of orders) {
    if (o.status === "cancelled" || new Date(o.created_at) < weekStart) continue;
    for (const i of o.order_items) {
      const s = sellers.get(i.product_name) ?? { qty: 0, revenue: 0 };
      s.qty += i.quantity;
      s.revenue += i.quantity * i.unit_price_paise;
      sellers.set(i.product_name, s);
    }
  }
  const topSellers = [...sellers.entries()].sort((a, b) => b[1].qty - a[1].qty).slice(0, 3);
  const productByName = new Map(products.map((p) => [p.name, p]));
  const withoutPhoto = products.filter((p) => p.image_paths.length === 0).length;
  const hasOrders = month.orders > 0;

  return (
    <div className="flex flex-col gap-5 lg:gap-8">
      {/* Greeting + shop link */}
      <section className="lg:bg-peach/60 lg:rounded-card flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-headline-xl lg:text-headline-lg text-[1.375rem] leading-7">{greetingIST(now)} 👋</h1>
            <p className="text-ink-soft mt-0.5 text-sm lg:text-base">
              <span className="lg:hidden">
                {store.name} · {store.city}
              </span>
              <span className="hidden lg:inline">
                {!store.is_accepting_orders ? (
                  "Your shop is paused. Buyers can look around but can't order."
                ) : month.pending > 0 ? (
                  <>
                    Your shop is open.{" "}
                    <strong className="text-brand">
                      {month.pending} new order{month.pending === 1 ? "" : "s"}
                    </strong>{" "}
                    {month.pending === 1 ? "needs" : "need"} confirming.
                  </>
                ) : (
                  "Your shop is open and taking orders."
                )}
              </span>
            </p>
          </div>
          <span className="lg:hidden">
            <AcceptingOrdersSwitch storeId={store.id} handle={store.handle} accepting={store.is_accepting_orders} />
          </span>
        </div>
        <div className="lg:w-[30rem] lg:shrink-0">
          <ShopLinkBar url={url} storeName={store.name} />
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Link
          href={hasOrders ? "/dashboard/orders" : "#"}
          className="rounded-card focus-visible:ring-brand/40 block outline-none focus-visible:ring-3"
        >
          <StatCard
            label="New orders"
            value={month.pending}
            icon={<ReceiptText />}
            tone={month.pending > 0 ? "butter" : "peach"}
            note={month.pending > 0 ? "Tap to review" : "None waiting"}
            className={cx("h-full", month.pending > 0 && "border-butter-strong bg-butter/60")}
          />
        </Link>
        <StatCard
          label="Today's sales"
          value={formatINR(today.gmv_paise)}
          icon={<IndianRupee />}
          tone="mint"
          note={salesNote(today)}
        />
        <StatCard
          label="This week"
          value={formatINR(week.gmv_paise)}
          icon={<CalendarDays />}
          tone="peach"
          note={week.orders > 0 ? salesNote(week) : "Last 7 days"}
        />
        <StatCard
          label="Best seller"
          value={
            <span className={cx("block truncate", week.top_product ? "text-headline-sm" : "text-ink-soft text-base")}>
              {week.top_product ?? "No sales yet"}
            </span>
          }
          icon={<Trophy />}
          tone="rose"
          note={topSellers[0] ? `${topSellers[0][1].qty} sold this week` : "Last 7 days"}
        />
      </section>

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start lg:gap-8">
        <div className="lg:col-span-8">
          {hasOrders ? (
            <IncomingOrders orders={rows} totalCount={month.orders} />
          ) : (
            <EmptyOrders url={url} storeName={store.name} emoji={cat.emoji} />
          )}
        </div>

        <div className="flex flex-col gap-5 lg:col-span-4">
          {/* Top sellers (desktop) */}
          <section className="border-line bg-surface shadow-card rounded-card hidden flex-col gap-4 border p-5 lg:flex">
            <div className="flex items-center justify-between">
              <h3 className="text-headline-sm flex items-center gap-2">
                <Flame className="text-accent size-5" /> Top sellers
              </h3>
              <span className="text-ink-soft text-xs">This week</span>
            </div>
            {topSellers.length === 0 ? (
              <p className="text-ink-soft text-sm">Your best sellers will show here after your first orders.</p>
            ) : (
              <ol className="flex flex-col gap-3">
                {topSellers.map(([name, s], i) => {
                  const p = productByName.get(name);
                  return (
                    <li key={name} className="flex items-center gap-3">
                      <ProductVisual
                        name={name}
                        imagePath={p?.image_paths[0]}
                        width={120}
                        fallbackEmoji={cat.emoji}
                        className="size-12 shrink-0 rounded-xl"
                        emojiClassName="text-2xl"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="text-label-md block truncate">{name}</span>
                        <span className="text-ink-soft text-xs">
                          {s.qty} sold · {formatINR(s.revenue)}
                        </span>
                      </span>
                      <span className="bg-cream text-ink-soft text-label-sm rounded-md px-1.5 py-0.5">#{i + 1}</span>
                    </li>
                  );
                })}
              </ol>
            )}
            <Link href="/dashboard/items" className="text-brand text-label-md flex items-center justify-between">
              Manage items <ArrowRight className="size-4" />
            </Link>
          </section>

          {/* Quick share (desktop) */}
          <section className="border-line bg-surface shadow-card rounded-card hidden flex-col gap-3 border p-5 lg:flex">
            <h3 className="text-headline-sm flex items-center gap-2">
              <Store className="text-brand size-5" /> Quick share
            </h3>
            <p className="text-ink-soft text-sm">
              Post your shop link on your WhatsApp Status or groups. Most first orders come from there.
            </p>
            <div className="flex flex-col gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Order from ${store.name} here: ${url}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={cx(buttonClass("whatsapp", "sm", true), "h-11")}
              >
                <WhatsAppIcon className="size-4" /> Share on WhatsApp
              </a>
              <Link href="/dashboard/share" className={cx(buttonClass("quiet", "sm", true), "h-11")}>
                <QrCode className="size-4" /> Open share kit
              </Link>
            </div>
          </section>

          {withoutPhoto > 0 && (
            <DismissibleTip storageKey="photos">
              <strong>Add photos</strong> to {withoutPhoto} item{withoutPhoto === 1 ? "" : "s"}. Buyers trust what they
              can see.{" "}
              <Link href="/dashboard/items" className="text-brand font-semibold underline">
                Go to items
              </Link>
            </DismissibleTip>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyOrders({ url, storeName, emoji }: { url: string; storeName: string; emoji: string }) {
  const display = url.replace(/^https?:\/\//, "");
  return (
    <section className="border-line bg-surface shadow-card rounded-card flex flex-col items-center gap-4 border p-5 text-center lg:p-8">
      <div className="bg-cream flex w-full items-center justify-center rounded-2xl py-6">
        <span className="bg-peach relative flex size-24 items-center justify-center rounded-full text-5xl">
          {emoji}
          <span className="bg-mint shadow-card absolute -right-1 -bottom-1 flex size-9 items-center justify-center rounded-full">
            <WhatsAppIcon className="text-brand size-5" />
          </span>
        </span>
      </div>
      <div className="max-w-sm">
        <h2 className="text-headline-sm">No orders yet. Share your link to get your first order</h2>
        <p className="text-ink-soft mt-1 text-sm">
          Send <span className="text-brand font-semibold">{display}</span> to neighbours and regular customers on
          WhatsApp.
        </p>
      </div>
      <div className="flex w-full max-w-sm flex-col gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`Hi! You can now see all my items and order from ${storeName} here: ${url}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass("whatsapp", "lg", true)}
        >
          <WhatsAppIcon className="size-5" /> Share on WhatsApp
        </a>
        <Link href="/dashboard/share" className={buttonClass("quiet", "md", true)}>
          <QrCode className="size-5" /> More ways to share
        </Link>
      </div>
    </section>
  );
}

function HomeSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-5" aria-busy="true" aria-label="Loading">
      <div className="bg-line/60 h-8 w-56 rounded-lg" />
      <div className="bg-line/50 h-14 rounded-2xl" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-line/50 rounded-card h-28" />
        ))}
      </div>
      <div className="bg-line/40 rounded-card h-64" />
    </div>
  );
}
