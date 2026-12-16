import type { Metadata } from "next";
import { ArrowRight, Heart } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CartProvider } from "@/modules/orders/components/cart";
import { CheckoutBar, CheckoutPanel } from "@/modules/orders/components/checkout-bar";
import { Catalog } from "@/modules/products/components/catalog";
import { getPublicCatalog } from "@/modules/products/queries";
import { StoreHero, StoreTopBar } from "@/modules/stores/components/store-header";
import { getPublicStore, listPrerenderHandles } from "@/modules/stores/queries";
import { storeCategory } from "@/modules/stores/schemas";

/**
 * Prerender the showcase stores; every other store is cached after its first visit (ISR), so a
 * store page is a cache hit rather than a database query. Seller edits call updateTag(storeTag).
 */
export async function generateStaticParams() {
  return (await listPrerenderHandles()).map((handle) => ({ handle }));
}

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

const orderSteps = ["Add items", "Send on WhatsApp", "Shop confirms"];

async function Store({ params }: { params: PageProps<"/[handle]">["params"] }) {
  const { handle } = await params;
  const store = await getPublicStore(handle);
  if (!store) notFound();
  const products = await getPublicCatalog(store.id, store.handle);

  return (
    <CartProvider storeHandle={store.handle}>
      <StoreTopBar store={store} />
      <StoreHero store={store} productCount={products.length} />

      <div className="mx-auto w-full max-w-7xl flex-1 px-4 pb-32 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8 lg:px-8 lg:pb-16">
        <main className="lg:col-span-8">
          {/* How to order: spelled out for first-time online buyers. Desktop has the order panel instead. */}
          <ol className="bg-surface border-line shadow-card mt-3 flex items-center justify-between gap-1 rounded-2xl border p-3 lg:hidden">
            {orderSteps.map((s, i) => (
              <li key={s} className="flex items-center gap-1.5">
                {i > 0 && <ArrowRight className="text-line mr-0.5 size-4 shrink-0" aria-hidden />}
                <span
                  className={`text-label-sm flex size-6 shrink-0 items-center justify-center rounded-full ${
                    ["bg-brand text-white", "bg-whatsapp text-ink", "bg-butter text-ink"][i]
                  }`}
                >
                  {i + 1}
                </span>
                <span className="text-label-sm text-ink">{s}</span>
              </li>
            ))}
          </ol>

          {products.length > 0 ? (
            <Catalog
              products={products}
              storeHandle={store.handle}
              fallbackEmoji={storeCategory(store.category).emoji}
            />
          ) : (
            <div className="rounded-card border-line bg-surface mt-6 border p-10 text-center">
              <p className="text-headline-sm">No items yet</p>
              <p className="text-ink-soft mt-1">This shop hasn&apos;t added items yet. Check back soon!</p>
            </div>
          )}

          {store.story && (
            <aside className="bg-peach/60 mt-6 flex items-start gap-3 rounded-2xl p-4">
              <span className="bg-surface flex size-10 shrink-0 items-center justify-center rounded-full">
                <Heart className="text-danger size-5" />
              </span>
              <div>
                <p className="text-label-lg">From the shop</p>
                <p className="text-ink-soft mt-0.5 text-sm whitespace-pre-line">{store.story}</p>
              </div>
            </aside>
          )}

          <p className="text-ink-soft mt-10 text-center text-sm">
            Shop made with{" "}
            <Link href="/" className="text-brand font-semibold">
              Nukkad
            </Link>{" "}
            · Make your own free shop
          </p>
        </main>

        <aside className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-24 pt-4">
            <CheckoutPanel storeHandle={store.handle} acceptingOrders={store.isAcceptingOrders} />
          </div>
        </aside>
      </div>

      <CheckoutBar storeHandle={store.handle} acceptingOrders={store.isAcceptingOrders} hideOnDesktop />
    </CartProvider>
  );
}

function StoreSkeleton() {
  return (
    <div className="flex-1 animate-pulse">
      <div className="h-16" />
      <div className="px-4 lg:px-0">
        <div className="bg-line/60 rounded-card h-64 lg:h-48 lg:rounded-none" />
      </div>
      <div className="mx-auto max-w-7xl px-4 lg:px-8">
        <div className="bg-line/60 mt-4 h-11 rounded-xl lg:w-2/3" />
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:w-2/3 xl:grid-cols-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-line/60 aspect-[3/4] rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
