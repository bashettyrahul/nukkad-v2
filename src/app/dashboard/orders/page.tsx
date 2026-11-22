import { redirect } from "next/navigation";
import { Suspense } from "react";
import { formatINR } from "@/lib/money";
import { OrderStatusSelect } from "@/modules/orders/components/order-status-select";
import { listStoreOrders } from "@/modules/orders/queries";
import { getMyStore } from "@/modules/stores/queries";

export default function OrdersPage() {
  return (
    <Suspense fallback={<p className="text-ink-soft">Loading orders…</p>}>
      <Orders />
    </Suspense>
  );
}

const dateFmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

async function Orders() {
  const store = await getMyStore();
  if (!store) redirect("/dashboard");
  const orders = await listStoreOrders(store.id);

  return (
    <section>
      <h1 className="text-2xl font-bold">Orders</h1>
      {orders.length === 0 && <p className="text-ink-soft mt-4">No orders yet. Share your shop link to get started.</p>}
      <ul className="mt-4 flex flex-col gap-3">
        {orders.map((o) => (
          <li key={o.id} className="rounded-card border-line border bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-semibold">#{o.short_code}</span>
                <span className="text-ink-soft ml-2 text-sm">{dateFmt.format(new Date(o.created_at))}</span>
              </div>
              <OrderStatusSelect orderId={o.id} status={o.status} />
            </div>
            <div className="mt-2 text-sm">
              {o.customers?.name} · {o.customers?.phone_e164}
              {o.customers?.area && ` · ${o.customers.area}`}
            </div>
            <ul className="text-ink-soft mt-2 text-sm">
              {o.order_items.map((i, idx) => (
                <li key={idx}>
                  {i.product_name} × {i.quantity}
                </li>
              ))}
            </ul>
            <div className="mt-2 font-semibold">{formatINR(o.total_paise)}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}
