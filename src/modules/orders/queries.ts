import "server-only";
import { createUserClient } from "@/lib/supabase/server";

export type StoreStats = {
  orders: number;
  pending: number;
  gmv_paise: number;
  customers: number;
  top_product: string | null;
};

/** Orders for the seller's store, newest first. RLS limits rows to the store's members. */
export async function listStoreOrders(storeId: string, limit = 50) {
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, short_code, status, payment_status, payment_method, total_paise, created_at, buyer_note, customers(name, phone_e164, area, city), order_items(product_name, quantity, unit_price_paise)",
    )
    .eq("store_id", storeId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

/** Order stats since `since` (default: last 30 days, as defined in the store_stats function). */
export async function getStoreStats(storeId: string, since?: Date): Promise<StoreStats> {
  const supabase = await createUserClient();
  const { data, error } = await supabase.rpc(
    "store_stats",
    since ? { p_store_id: storeId, p_since: since.toISOString() } : { p_store_id: storeId },
  );
  if (error) throw error;
  return data as StoreStats;
}

/** One order with its customer, lines (with product photos) and payments. RLS limits it to the store's members. */
export async function getStoreOrder(storeId: string, orderId: string) {
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, short_code, status, payment_status, payment_method, subtotal_paise, delivery_paise, total_paise, created_at, buyer_note, customer_id, customers(name, phone_e164, area, city), order_items(id, product_name, quantity, unit_price_paise, line_total_paise, products(image_paths)), payments(status, payment_url, provider, created_at)",
    )
    .eq("store_id", storeId)
    .eq("id", orderId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** How many orders this customer has placed with the store (for "Regular customer"). */
export async function countCustomerOrders(storeId: string, customerId: string) {
  const supabase = await createUserClient();
  const { count, error } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("store_id", storeId)
    .eq("customer_id", customerId);
  if (error) throw error;
  return count ?? 0;
}
