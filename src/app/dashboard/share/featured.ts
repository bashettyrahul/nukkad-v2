import "server-only";
import { listStoreOrders } from "@/modules/orders/queries";
import { listMyProducts } from "@/modules/products/queries";

export type FeaturedItem = { name: string; description: string | null; pricePaise: number; imagePath: string | null };

/** Up to 3 items to show off: best sellers from recent orders first, then other visible, in-stock items. */
export async function featuredItems(storeId: string): Promise<FeaturedItem[]> {
  const [products, orders] = await Promise.all([listMyProducts(storeId), listStoreOrders(storeId, 100)]);
  const available = products.filter((p) => p.is_visible && (p.stock === null || p.stock > 0));
  const sold = new Map<string, number>();
  for (const o of orders) {
    if (o.status === "cancelled") continue;
    for (const i of o.order_items) sold.set(i.product_name, (sold.get(i.product_name) ?? 0) + i.quantity);
  }
  const ranked = [...available].sort((a, b) => (sold.get(b.name) ?? 0) - (sold.get(a.name) ?? 0));
  return ranked.slice(0, 3).map((p) => ({
    name: p.name,
    description: p.description,
    pricePaise: p.price_paise,
    imagePath: p.image_paths[0] ?? null,
  }));
}
