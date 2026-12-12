import { ArrowLeft, CheckCircle2, Clock, IndianRupee, MapPin, Phone, Send, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";
import { cx } from "@/lib/cx";
import { formatINR } from "@/lib/money";
import { formatPhone } from "@/lib/phone";
import { timeAgo } from "@/lib/time";
import { whatsappLink } from "@/modules/messaging/whatsapp";
import { WhatsAppIcon } from "@/modules/orders/components/checkout-bar";
import { MARK_PAID_STEP, NEXT_STEP, OrderStatusPill } from "@/modules/orders/components/order-status";
import { OrderStepper } from "@/modules/orders/components/order-stepper";
import { SetStatusButton } from "@/modules/orders/components/set-status-button";
import { countCustomerOrders, getStoreOrder } from "@/modules/orders/queries";
import { orderStage } from "@/modules/orders/schemas";
import { ProductVisual } from "@/modules/products/components/product-visual";
import { getMyStore } from "@/modules/stores/queries";
import { storeCategory } from "@/modules/stores/schemas";

export const metadata: Metadata = { title: "Order" };

type Props = PageProps<"/dashboard/orders/[id]">;

export default function OrderDetailPage({ params }: Props) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <OrderDetail params={params} />
    </Suspense>
  );
}

async function OrderDetail({ params }: { params: Props["params"] }) {
  await connection(); // reads the session and "now"
  const [{ id }, store] = await Promise.all([params, getMyStore()]);
  if (!store) redirect("/onboarding");
  if (!z.uuid().safeParse(id).success) notFound();
  const order = await getStoreOrder(store.id, id);
  if (!order) notFound();

  const now = new Date();
  const customer = order.customers;
  const orderCount = await countCustomerOrders(store.id, order.customer_id);
  const payment = [...order.payments].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const stage = orderStage(order);
  const isPaid = order.payment_status === "paid";
  // A delivered but unpaid order (e.g. cash still to collect) keeps "Mark paid" as its next step.
  const next = order.status === "fulfilled" && !isPaid ? MARK_PAID_STEP : NEXT_STEP[stage];
  const open = order.status !== "fulfilled" && order.status !== "cancelled";
  // "Mark as paid" as a shortcut only while the main button is still "Confirm".
  // Online (gateway) payments are confirmed by the payment provider, never by hand.
  const canMarkPaid = !isPaid && order.status === "pending" && order.payment_method !== "gateway";
  const qty = order.order_items.reduce((n, i) => n + i.quantity, 0);
  const emoji = storeCategory(store.category).emoji;

  const chat = customer
    ? whatsappLink(
        customer.phone_e164,
        `Hi ${customer.name}, about your order #${order.short_code} from ${store.name}:`,
      )
    : null;
  const payLink =
    customer && payment?.payment_url && !isPaid
      ? whatsappLink(
          customer.phone_e164,
          `Hi ${customer.name}, your order #${order.short_code} from ${store.name} is confirmed. Total ${formatINR(order.total_paise)}. Pay here: ${payment.payment_url}`,
        )
      : null;

  const actions = (
    <div className="flex flex-col gap-2">
      {next && (
        <SetStatusButton orderId={order.id} status={next.status} className="h-[52px] text-base">
          <CheckCircle2 className="size-5" />
          {next.status === "confirmed" ? `Confirm order · ${formatINR(order.total_paise)}` : next.label}
        </SetStatusButton>
      )}
      {open && (
        <div className={cx("grid gap-2", canMarkPaid ? "grid-cols-2" : "grid-cols-1")}>
          {payLink ? (
            <a
              href={payLink}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-whatsapp text-ink hover:bg-whatsapp-strong text-label-md flex h-12 items-center justify-center gap-1.5 rounded-xl px-2"
            >
              <Send className="size-4" /> Send UPI link
            </a>
          ) : (
            chat && (
              <a
                href={chat}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-whatsapp text-ink hover:bg-whatsapp-strong text-label-md flex h-12 items-center justify-center gap-1.5 rounded-xl px-2"
              >
                <WhatsAppIcon className="size-4" /> Message customer
              </a>
            )
          )}
          {canMarkPaid && (
            <SetStatusButton orderId={order.id} status="paid" look="quiet" className="h-12">
              <IndianRupee className="size-4" /> Mark as paid
            </SetStatusButton>
          )}
        </div>
      )}
      {open && (
        <SetStatusButton
          orderId={order.id}
          status="cancelled"
          look="danger"
          confirmText={`Cancel order #${order.short_code}? The customer won't be told automatically.`}
          className="h-10"
        >
          Cancel order
        </SetStatusButton>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-4 pb-48 lg:pb-0">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Link
          href="/dashboard/orders"
          aria-label="Back to orders"
          className="hover:bg-cream -ml-2 flex size-11 shrink-0 items-center justify-center rounded-full"
        >
          <ArrowLeft className="size-[22px]" />
        </Link>
        <div className="min-w-0">
          <h1 className="text-headline-md lg:text-headline-lg">Order #{order.short_code}</h1>
          <p className="text-ink-soft flex items-center gap-2 text-xs">
            <OrderStatusPill status={stage} />
            <span className="flex items-center gap-1">
              <Clock className="size-3.5" /> Placed {timeAgo(order.created_at, now)}
            </span>
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12 lg:items-start lg:gap-6">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <OrderStepper status={stage} />

          {/* Items */}
          <section className="border-line bg-surface shadow-card rounded-card border p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-headline-sm">Order items</h2>
              <span className="bg-cream text-ink-soft text-label-sm rounded-full px-2.5 py-1">
                {order.order_items.length} item{order.order_items.length === 1 ? "" : "s"} ({qty} qty)
              </span>
            </div>
            <ul className="divide-line divide-y">
              {order.order_items.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-3">
                  <ProductVisual
                    name={i.product_name}
                    imagePath={i.products?.image_paths[0]}
                    width={160}
                    fallbackEmoji={emoji}
                    className="size-16 shrink-0 rounded-xl"
                    emojiClassName="text-3xl"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-label-lg">{i.product_name}</p>
                      <span className="text-label-lg shrink-0">{formatINR(i.line_total_paise)}</span>
                    </div>
                    <p className="text-ink-soft text-xs">{formatINR(i.unit_price_paise)} each</p>
                    <span className="text-brand text-label-sm">Qty: {i.quantity}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Bill */}
          <section className="border-line bg-surface shadow-card rounded-card border p-4">
            <h2 className="text-headline-sm mb-2">Bill</h2>
            <dl className="flex flex-col gap-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Items subtotal</dt>
                <dd className="font-semibold">{formatINR(order.subtotal_paise)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">Delivery</dt>
                <dd className="font-semibold">{order.delivery_paise > 0 ? formatINR(order.delivery_paise) : "Free"}</dd>
              </div>
              <div className="border-line flex items-baseline justify-between border-t pt-3">
                <dt className="text-headline-sm">Total</dt>
                <dd className="text-price text-brand">{formatINR(order.total_paise)}</dd>
              </div>
            </dl>
            <div className={cx("mt-4 flex items-start gap-3 rounded-xl p-3", isPaid ? "bg-brand-soft" : "bg-butter")}>
              <Wallet className={cx("mt-0.5 size-5 shrink-0", isPaid ? "text-brand" : "text-accent")} />
              <div className="text-sm">
                <p className="text-label-md">
                  {isPaid ? "Paid" : order.status === "cancelled" ? "Not paid" : "Not paid yet"}
                </p>
                <p className="text-ink-soft text-xs">
                  {isPaid
                    ? "Payment received for this order."
                    : payment?.payment_url
                      ? "A UPI payment link was created. Send it on WhatsApp after confirming."
                      : "The customer pays you directly (UPI or cash) after you confirm."}
                </p>
              </div>
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-4 lg:sticky lg:top-8 lg:col-span-5">
          {/* Customer */}
          {customer && (
            <section className="border-line bg-surface shadow-card rounded-card border p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-headline-sm">{customer.name}</h2>
                    {orderCount > 1 && (
                      <span className="bg-brand-soft text-brand-strong text-label-sm rounded px-1.5 py-0.5">
                        Regular · {orderCount} orders
                      </span>
                    )}
                  </div>
                  <p className="text-ink-soft mt-0.5 text-sm">{formatPhone(customer.phone_e164)}</p>
                </div>
                <span className="bg-peach text-brand-strong flex size-11 shrink-0 items-center justify-center rounded-full font-bold">
                  {customer.name.trim().charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <a
                  href={`tel:${customer.phone_e164}`}
                  className="bg-cream text-brand hover:bg-line/60 text-label-lg flex h-12 items-center justify-center gap-2 rounded-xl"
                >
                  <Phone className="size-[18px]" /> Call
                </a>
                {chat && (
                  <a
                    href={chat}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-mint text-brand-strong hover:bg-mint-strong text-label-lg flex h-12 items-center justify-center gap-2 rounded-xl"
                  >
                    <WhatsAppIcon className="size-[18px]" /> WhatsApp
                  </a>
                )}
              </div>
              {(customer.area || customer.city) && (
                <div className="bg-cream/70 mt-3 flex items-start gap-2.5 rounded-xl p-3">
                  <MapPin className="text-brand mt-0.5 size-5 shrink-0" />
                  <div>
                    <p className="text-ink-soft text-label-sm">Delivery area</p>
                    <p className="text-sm font-medium">{[customer.area, customer.city].filter(Boolean).join(", ")}</p>
                  </div>
                </div>
              )}
            </section>
          )}

          {order.buyer_note && (
            <section className="bg-butter rounded-card p-4">
              <p className="text-label-sm text-accent mb-1 uppercase">📝 Note from customer</p>
              <p className="text-headline-sm italic">“{order.buyer_note}”</p>
            </section>
          )}

          {/* Actions: inline on desktop, pinned to the bottom on phones */}
          {(open || next) && (
            <>
              <section className="border-line bg-surface shadow-card rounded-card hidden border p-4 lg:block">
                {actions}
              </section>
              <div className="border-line bg-surface/95 shadow-bar fixed inset-x-0 bottom-16 z-20 border-t px-4 pt-3 pb-2 backdrop-blur-md lg:hidden">
                <div className="mx-auto max-w-md">{actions}</div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-4" aria-busy="true" aria-label="Loading order">
      <div className="bg-line/60 h-10 w-56 rounded-lg" />
      <div className="bg-line/40 rounded-card h-24" />
      <div className="bg-line/40 rounded-card h-56" />
      <div className="bg-line/40 rounded-card h-40" />
    </div>
  );
}
