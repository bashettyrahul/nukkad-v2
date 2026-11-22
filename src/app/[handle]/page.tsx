import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatINR } from "@/lib/money";
import { catalogImageUrl } from "@/lib/storage";
import { AddToCartButton } from "@/modules/orders/components/add-to-cart-button";
import { CartProvider } from "@/modules/orders/components/cart";
import { CheckoutBar } from "@/modules/orders/components/checkout-bar";
import { getPublicCatalog } from "@/modules/products/queries";
import { getPublicStore } from "@/modules/stores/queries";

export async function generateMetadata({ params }: PageProps<"/[handle]">): Promise<Metadata> {
  const { handle } = await params;
  const store = await getPublicStore(handle);
  if (!store) return { title: "Shop not found" };
  return {
    title: store.name,
    description: store.tagline ?? `Order from ${store.name} in ${store.city} on WhatsApp.`,
    openGraph: { title: store.name, description: store.tagline ?? undefined, type: "website" },
  };
}

export default function StorePage({ params }: PageProps<"/[handle]">) {
  return (
    <Suspense fallback={<StoreSkeleton />}>
      <Store params={params} />
    </Suspense>
  );
}

async function Store({ params }: { params: PageProps<"/[handle]">["params"] }) {
  const { handle } = await params;
  const store = await getPublicStore(handle);
  if (!store) notFound();
  const products = await getPublicCatalog(store.id, store.handle);

  return (
    <CartProvider storeHandle={store.handle}>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-8 pb-32">
        <header>
          <h1 className="text-3xl font-bold">{store.name}</h1>
          {store.tagline && <p className="text-ink-soft mt-2">{store.tagline}</p>}
          <p className="text-ink-soft mt-1 text-sm">{store.city}</p>
          {!store.isAcceptingOrders && (
            <p className="bg-accent/15 mt-3 rounded-lg px-3 py-2 text-sm">This shop is not taking orders right now.</p>
          )}
        </header>

        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {products.map((p) => (
            <li key={p.id} className="rounded-card border-line flex flex-col overflow-hidden border bg-white">
              <Link href={`/${store.handle}/p/${p.slug}`} className="block">
                {p.imagePaths[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Supabase renders resized images
                  <img
                    src={catalogImageUrl(p.imagePaths[0], 600)}
                    alt={p.name}
                    className="aspect-square w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="bg-paper flex aspect-[4/3] items-center justify-center text-3xl" aria-hidden>
                    🛍️
                  </div>
                )}
              </Link>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <Link href={`/${store.handle}/p/${p.slug}`} className="font-semibold">
                  {p.name}
                </Link>
                {p.description && <p className="text-ink-soft line-clamp-2 text-sm">{p.description}</p>}
                <div className="mt-auto flex items-center justify-between pt-2">
                  <span className="font-bold">{formatINR(p.pricePaise)}</span>
                  <AddToCartButton productId={p.id} name={p.name} pricePaise={p.pricePaise} disabled={!p.inStock} />
                </div>
              </div>
            </li>
          ))}
        </ul>
        {products.length === 0 && <p className="text-ink-soft mt-8">This shop hasn&apos;t added products yet.</p>}

        <CheckoutBar storeHandle={store.handle} acceptingOrders={store.isAcceptingOrders} />
      </main>
    </CartProvider>
  );
}

function StoreSkeleton() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 animate-pulse px-5 pt-8">
      <div className="bg-line h-8 w-48 rounded" />
      <div className="bg-line mt-3 h-4 w-72 rounded" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-card bg-line h-56" />
        ))}
      </div>
    </main>
  );
}
