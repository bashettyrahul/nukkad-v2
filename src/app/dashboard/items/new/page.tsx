import { ArrowLeft, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ProductForm } from "@/modules/products/components/product-form";
import { listMyProducts } from "@/modules/products/queries";
import { getMyStore } from "@/modules/stores/queries";
import { storeCategory } from "@/modules/stores/schemas";

export const metadata: Metadata = { title: "Add item" };

export default function NewItemPage() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <Link
            href="/dashboard/items"
            aria-label="Back to items"
            className="hover:bg-cream -ml-2 flex size-11 items-center justify-center rounded-full"
          >
            <ArrowLeft className="size-[22px]" />
          </Link>
          <h1 className="text-headline-md lg:text-headline-lg">Add item</h1>
        </div>
        <Link
          href="/dashboard/items"
          aria-label="Close"
          className="text-ink-soft hover:bg-cream flex size-11 items-center justify-center rounded-full lg:hidden"
        >
          <X className="size-[22px]" />
        </Link>
      </div>
      <Suspense fallback={<div className="bg-line/40 rounded-card h-96 animate-pulse" />}>
        <NewItem />
      </Suspense>
    </div>
  );
}

async function NewItem() {
  await connection(); // reads the session
  const store = await getMyStore();
  if (!store) redirect("/onboarding");
  const products = await listMyProducts(store.id);
  const sections = [...new Set(products.map((p) => p.section).filter((s): s is string => !!s))];
  return (
    <ProductForm
      storeId={store.id}
      sections={sections}
      fallbackEmoji={storeCategory(store.category).emoji}
      doneHref="/dashboard/items"
    />
  );
}
