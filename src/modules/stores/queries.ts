import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { createUserClient } from "@/lib/supabase/server";
import { requireUser } from "@/modules/auth/dal";
import { isStoreHandle, SHELL_HANDLE } from "./schemas";
import { storeDirectoryTag, storeTag } from "./tags";

export type PublicStore = {
  id: string;
  handle: string;
  name: string;
  tagline: string | null;
  story: string | null;
  category: string;
  city: string;
  whatsappE164: string;
  logoPath: string | null;
  theme: number;
  isAcceptingOrders: boolean;
};

/**
 * Public store profile. Cached; invalidated by `storeTag(handle)`.
 * Strings that cannot be a handle return null without a query or a cache entry.
 */
export async function getPublicStore(handle: string): Promise<PublicStore | null> {
  return isStoreHandle(handle) ? getPublicStoreCached(handle) : null;
}

async function getPublicStoreCached(handle: string): Promise<PublicStore | null> {
  "use cache";
  cacheTag(storeTag(handle));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("stores")
    .select("id, handle, name, tagline, story, category, city, whatsapp_e164, logo_path, theme, is_accepting_orders")
    .eq("handle", handle)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    id: data.id,
    handle: data.handle,
    name: data.name,
    tagline: data.tagline,
    story: data.story,
    category: data.category,
    city: data.city,
    whatsappE164: data.whatsapp_e164,
    logoPath: data.logo_path,
    theme: data.theme,
    isAcceptingOrders: data.is_accepting_orders,
  };
}

/**
 * The signed-in seller's store: the first live store they are a member of (one store per seller
 * in the UI for now). Filters by membership explicitly, so platform admins, who can read every
 * store through RLS, still get their own store here.
 */
export async function getMyStore() {
  const user = await requireUser();
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("stores")
    .select("*, store_members!inner(role)")
    .eq("store_members.user_id", user.id)
    .is("deleted_at", null)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { store_members, ...store } = data;
  return { ...store, role: store_members[0]?.role ?? "staff" };
}

export type ShowcaseStore = {
  handle: string;
  name: string;
  tagline: string | null;
  category: string;
  city: string;
  theme: number;
  productCount: number;
};

/**
 * Published stores for the home page "sample shops" row. Cached; never throws, so the
 * home page still renders (without the row) if the database is unreachable at build time.
 */
export async function listShowcaseStores(limit = 8): Promise<ShowcaseStore[]> {
  "use cache";
  cacheTag(storeDirectoryTag);
  cacheLife("hours");

  try {
    const { data, error } = await createPublicClient()
      .from("stores")
      .select("handle, name, tagline, category, city, theme, products(count)")
      .order("created_at")
      .limit(limit);
    if (error) throw error;
    return (data as unknown as (Omit<ShowcaseStore, "productCount"> & { products: { count: number }[] })[])
      .map(({ products, ...s }) => ({ ...s, productCount: products[0]?.count ?? 0 }))
      .filter((s) => s.productCount > 0);
  } catch (err) {
    console.error("listShowcaseStores failed", err);
    return [];
  }
}

/**
 * Handles to prerender at build time for `/[handle]` (`generateStaticParams`). Other stores are
 * rendered on their first visit and then served from the cache like these (ISR). Falls back to a
 * placeholder handle when the database is unreachable (CI), because the list must not be empty.
 */
export async function listPrerenderHandles(): Promise<string[]> {
  const handles = (await listShowcaseStores()).map((s) => s.handle);
  return handles.length > 0 ? handles : [SHELL_HANDLE];
}
