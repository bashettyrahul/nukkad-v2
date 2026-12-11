"use server";
import { updateTag } from "next/cache";
import { z } from "zod";
import { fail, ok, type FormState } from "@/lib/result";
import { slugify } from "@/lib/slug";
import { createUserClient } from "@/lib/supabase/server";
import { requireUser } from "@/modules/auth/dal";
import { getMyStore } from "@/modules/stores/queries";
import { storeTag } from "@/modules/stores/tags";
import { productFormSchema } from "./schemas";

export async function createProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const store = await getMyStore();
  if (!store) return fail("Create your store first");

  const parsed = productFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please fix the highlighted fields", z.flattenError(parsed.error).fieldErrors);

  const imagePaths = formData
    .getAll("imagePaths")
    .map(String)
    .filter((p) => p.startsWith(`${store.id}/`)) // only images uploaded into this store's folder
    .slice(0, 8);

  const supabase = await createUserClient();
  const base = slugify(parsed.data.name) || "item";
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${attempt + 1}`;
    const { error } = await supabase.from("products").insert({
      store_id: store.id,
      slug,
      name: parsed.data.name,
      description: parsed.data.description || null,
      price_paise: parsed.data.price,
      compare_at_paise: parsed.data.compareAt,
      is_visible: parsed.data.visible,
      stock: parsed.data.stock,
      section: parsed.data.section,
      image_paths: imagePaths,
    });
    if (!error) {
      updateTag(storeTag(store.handle));
      return ok(undefined);
    }
    if (error.code !== "23505") return fail("Could not save the product. Please try again.");
  }
  return fail("A product with this name already exists");
}

export async function setProductVisibility(productId: string, visible: boolean) {
  await requireUser();
  const store = await getMyStore();
  if (!store) throw new Error("No store");
  const supabase = await createUserClient();
  const { error } = await supabase
    .from("products")
    .update({ is_visible: visible })
    .eq("id", productId)
    .eq("store_id", store.id);
  if (error) throw new Error("Could not update the product");
  updateTag(storeTag(store.handle));
}

/** In stock / sold out. Sold out sets stock to 0; back in stock clears it (stock not tracked). */
export async function setProductInStock(productId: string, inStock: boolean) {
  await requireUser();
  const store = await getMyStore();
  if (!store) throw new Error("No store");
  const supabase = await createUserClient();
  const { error } = await supabase
    .from("products")
    .update({ stock: inStock ? null : 0 })
    .eq("id", productId)
    .eq("store_id", store.id);
  if (error) throw new Error("Could not update the product");
  updateTag(storeTag(store.handle));
}
