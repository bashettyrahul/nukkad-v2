import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { createUserClient } from "@/lib/supabase/server";
import { storeTag } from "@/modules/stores/tags";

export type PublicProduct = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  pricePaise: number;
  compareAtPaise: number | null;
  imagePaths: string[];
  inStock: boolean;
  section: string | null;
};

const columns = "id, slug, name, description, price_paise, compare_at_paise, image_paths, stock, section";

type Row = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price_paise: number;
  compare_at_paise: number | null;
  image_paths: string[];
  stock: number | null;
  section: string | null;
};

const toPublic = (p: Row): PublicProduct => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  description: p.description,
  pricePaise: p.price_paise,
  compareAtPaise: p.compare_at_paise,
  imagePaths: p.image_paths,
  inStock: p.stock === null || p.stock > 0,
  section: p.section,
});

/** Visible products of a store, cached with the store's tag. */
export async function getPublicCatalog(storeId: string, handle: string): Promise<PublicProduct[]> {
  "use cache";
  cacheTag(storeTag(handle));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("products")
    .select(columns)
    .eq("store_id", storeId)
    .order("position")
    .order("created_at")
    .limit(200);
  if (error) throw error;
  return data.map(toPublic);
}

export async function getPublicProduct(storeId: string, handle: string, slug: string) {
  "use cache";
  cacheTag(storeTag(handle));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("products")
    .select(columns)
    .eq("store_id", storeId)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data ? toPublic(data) : null;
}

/** All products (including hidden) for the seller's dashboard. RLS scopes it to the owner. */
export async function listMyProducts(storeId: string) {
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("store_id", storeId)
    .is("deleted_at", null)
    .order("position")
    .order("created_at");
  if (error) throw error;
  return data;
}
