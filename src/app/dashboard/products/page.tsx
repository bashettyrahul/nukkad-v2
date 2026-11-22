import { redirect } from "next/navigation";
import { Suspense } from "react";
import { formatINR } from "@/lib/money";
import { ProductForm } from "@/modules/products/components/product-form";
import { VisibilityToggle } from "@/modules/products/components/visibility-toggle";
import { listMyProducts } from "@/modules/products/queries";
import { getMyStore } from "@/modules/stores/queries";

export default function ProductsPage() {
  return (
    <Suspense fallback={<p className="text-ink-soft">Loading products…</p>}>
      <Products />
    </Suspense>
  );
}

async function Products() {
  const store = await getMyStore();
  if (!store) redirect("/dashboard");
  const products = await listMyProducts(store.id);

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
      <section>
        <h1 className="text-2xl font-bold">Products</h1>
        {products.length === 0 ? (
          <p className="text-ink-soft mt-4">No products yet. Add your first one.</p>
        ) : (
          <ul className="divide-line rounded-card border-line mt-4 divide-y border bg-white">
            {products.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 p-4">
                <div>
                  <div className="font-medium">{p.name}</div>
                  <div className="text-ink-soft text-sm">
                    {formatINR(p.price_paise)}
                    {p.stock !== null && ` · ${p.stock} in stock`}
                  </div>
                </div>
                <VisibilityToggle productId={p.id} visible={p.is_visible} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <aside>
        <h2 className="text-lg font-semibold">Add a product</h2>
        <ProductForm />
      </aside>
    </div>
  );
}
