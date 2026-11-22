import Link from "next/link";
import { Suspense } from "react";
import { publicEnv } from "@/lib/env";
import { formatINR } from "@/lib/money";
import { getStoreStats } from "@/modules/orders/queries";
import { getMyStore } from "@/modules/stores/queries";
import { CreateStoreForm } from "@/modules/stores/components/create-store-form";

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-ink-soft">Loading your shop…</p>}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const store = await getMyStore();
  if (!store) {
    return (
      <section className="max-w-lg">
        <h1 className="text-2xl font-bold">Set up your shop</h1>
        <p className="text-ink-soft mt-2">Takes about two minutes. You can change everything later.</p>
        <CreateStoreForm />
      </section>
    );
  }

  const stats = await getStoreStats(store.id);
  const url = `${publicEnv.NEXT_PUBLIC_SITE_URL}/${store.handle}`;
  const tiles = [
    { label: "Orders (30 days)", value: String(stats.orders) },
    { label: "Waiting for you", value: String(stats.pending) },
    { label: "Sales (30 days)", value: formatINR(stats.gmv_paise) },
    { label: "Customers", value: String(stats.customers) },
  ];

  return (
    <section>
      <h1 className="text-2xl font-bold">{store.name}</h1>
      <p className="text-ink-soft mt-1">
        Your link:{" "}
        <Link href={`/${store.handle}`} className="text-brand font-medium">
          {url.replace(/^https?:\/\//, "")}
        </Link>
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-card border-line border bg-white p-4">
            <div className="text-ink-soft text-sm">{t.label}</div>
            <div className="mt-1 text-2xl font-bold">{t.value}</div>
          </div>
        ))}
      </div>
      {stats.top_product && <p className="text-ink-soft mt-4 text-sm">Best seller: {stats.top_product}</p>}
    </section>
  );
}
