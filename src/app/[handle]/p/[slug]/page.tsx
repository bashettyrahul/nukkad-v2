import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatINR } from "@/lib/money";
import { catalogImageUrl } from "@/lib/storage";
import { AddToCartButton } from "@/modules/orders/components/add-to-cart-button";
import { CartProvider } from "@/modules/orders/components/cart";
import { CheckoutBar } from "@/modules/orders/components/checkout-bar";
import { getPublicProduct } from "@/modules/products/queries";
import { getPublicStore } from "@/modules/stores/queries";

type Props = PageProps<"/[handle]/p/[slug]">;

async function load(params: Props["params"]) {
  const { handle, slug } = await params;
  const store = await getPublicStore(handle);
  if (!store) return null;
  const product = await getPublicProduct(store.id, store.handle, slug);
  return product ? { store, product } : null;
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

  return (
    <CartProvider storeHandle={store.handle}>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-6 pb-32">
        <Link href={`/${store.handle}`} className="text-brand text-sm">
          ← {store.name}
        </Link>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          {product.imagePaths[0] ? (
            // eslint-disable-next-line @next/next/no-img-element -- Supabase renders resized images
            <img
              src={catalogImageUrl(product.imagePaths[0], 900)}
              alt={product.name}
              className="rounded-card aspect-square w-full object-cover"
            />
          ) : (
            <div className="rounded-card flex aspect-square items-center justify-center bg-white text-5xl" aria-hidden>
              🛍️
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold">{product.name}</h1>
            <p className="mt-2 text-xl font-bold">{formatINR(product.pricePaise)}</p>
            {product.description && <p className="text-ink-soft mt-4 whitespace-pre-line">{product.description}</p>}
            <div className="mt-6">
              <AddToCartButton
                productId={product.id}
                name={product.name}
                pricePaise={product.pricePaise}
                disabled={!product.inStock}
              />
            </div>
          </div>
        </div>
        <CheckoutBar storeHandle={store.handle} acceptingOrders={store.isAcceptingOrders} />
      </main>
    </CartProvider>
  );
}
