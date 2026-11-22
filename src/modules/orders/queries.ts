import "server-only";
import { createUserClient } from "@/lib/supabase/server";

export type StoreStats = {
  orders: number;
  pending: number;
  gmv_paise: number;
  customers: number;
  top_product: string | null;
};

/** Orders for the seller's store, newest first. RLS limits rows to the owner. */
export async function listStoreOrders(storeId: string, limit = 50) {
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, short_code, status, total_paise, created_at, buyer_note, customers(name, phone_e164, area, city), order_items(product_name, quantity, unit_price_paise)",
    )
    .eq("store_id", storeId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

export async function getStoreStats(storeId: string): Promise<StoreStats> {
  const supabase = await createUserClient();
  const { data, error } = await supabase.rpc("store_stats", { p_store_id: storeId });
  if (error) throw error;
  return data as StoreStats;
}
