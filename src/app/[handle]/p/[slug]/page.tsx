import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatINR } from "@/lib/money";
import { catalogImageUrl } from "@/lib/storage";
import { AddToCartButton } from "@/modules/orders/components/add-to-cart-button";
import { CartProvider } from "@/modules/orders/components/cart";
import { CheckoutBar } from "@/modules/orders/components/checkout-bar";
import { ProductVisual } from "@/modules/products/components/product-visual";
import { getPublicProduct, listPrerenderProducts } from "@/modules/products/queries";
import { StoreBackLink } from "@/modules/stores/components/store-header";
import { getPublicStore } from "@/modules/stores/queries";
import { storeCategory } from "@/modules/stores/schemas";

type Props = PageProps<"/[handle]/p/[slug]">;

async function load(params: Props["params"]) {
  const { handle, slug } = await params;
  const store = await getPublicStore(handle);
  if (!store) return null;
  const product = await getPublicProduct(store.id, store.handle, slug);
  return product ? { store, product } : null;
}

/**
 * One product per prerendered store; the rest are cached after their first visit (see the store
 * page). Lists both params: the store page's generateStaticParams does not reach this segment.
 */
export async function generateStaticParams() {
  return listPrerenderProducts();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  if (!data) return { title: "Product not found" };
  const { store, product } = data;
  const title = `${product.name} · ${formatINR(product.pricePaise)}`;
  return {
    title: `${product.name} — ${store.name}`,
    description: product.description ?? `Order ${product.name} from ${store.name} on WhatsApp.`,
    openGraph: {
      title,
      description: product.description ?? undefined,
      images: product.imagePaths[0] ? [catalogImageUrl(product.imagePaths[0], 1200)] : undefined,
    },
  };
}

export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-8" />}>
      <Product params={params} />
    </Suspense>
  );
}

async function Product({ params }: { params: Props["params"] }) {
  const data = await load(params);
  if (!data) notFound();
  const { store, product } = data;
  const off =
    product.compareAtPaise && product.compareAtPaise > product.pricePaise
      ? Math.round(((product.compareAtPaise - product.pricePaise) / product.compareAtPaise) * 100)
      : 0;

  return (
    <CartProvider storeHandle={store.handle}>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-32 sm:px-6">
        <StoreBackLink store={store} />
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          <ProductVisual
            name={product.name}
            imagePath={product.imagePaths[0]}
            width={900}
            fallbackEmoji={storeCategory(store.category).emoji}
            className="aspect-square w-full rounded-3xl"
            emojiClassName="text-8xl"
          />
          <div>
            {product.section && (
              <p className="text-brand text-sm font-bold tracking-wide uppercase">{product.section}</p>
            )}
            <h1 className="mt-1 text-3xl leading-tight font-bold">{product.name}</h1>
            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-bold">{formatINR(product.pricePaise)}</span>
              {off > 0 && (
                <>
                  <span className="text-ink-soft text-lg line-through">{formatINR(product.compareAtPaise!)}</span>
                  <span className="bg-danger rounded-full px-2.5 py-0.5 text-sm font-bold text-white">{off}% OFF</span>
                </>
              )}
            </div>
            {product.description && (
              <p className="text-ink-soft mt-4 text-lg whitespace-pre-line">{product.description}</p>
            )}
            <div className="mt-6">
              <AddToCartButton
                productId={product.id}
                name={product.name}
                pricePaise={product.pricePaise}
                disabled={!product.inStock}
                block
              />
            </div>
            <ul className="text-ink-soft mt-6 space-y-2 text-[15px]">
              <li>💬 You order on WhatsApp. No app or login needed.</li>
              <li>
                📍 Sold by {store.name}, {store.city}
              </li>
            </ul>
          </div>
        </div>
        <CheckoutBar storeHandle={store.handle} acceptingOrders={store.isAcceptingOrders} />
      </main>
    </CartProvider>
  );
}
