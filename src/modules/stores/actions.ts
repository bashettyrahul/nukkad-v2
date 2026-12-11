"use server";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, ok, type FormState } from "@/lib/result";
import { createUserClient } from "@/lib/supabase/server";
import { requireUser } from "@/modules/auth/dal";
import { getMyStore } from "./queries";
import { createStoreSchema, updateStoreSchema } from "./schemas";
import { storeDirectoryTag, storeTag } from "./tags";

export async function createStore(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = createStoreSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please fix the highlighted fields", z.flattenError(parsed.error).fieldErrors);

  const { name, handle, category, city, whatsapp, tagline } = parsed.data;
  const supabase = await createUserClient();
  const { error } = await supabase.from("stores").insert({
    owner_id: user.id,
    name,
    handle,
    category,
    city,
    whatsapp_e164: whatsapp,
    tagline: tagline ?? null,
  });

  if (error?.code === "23505") return fail("That handle is taken", { handle: ["That handle is taken"] });
  if (error) return fail("Could not create your store. Please try again.");

  updateTag(storeTag(handle));
  updateTag(storeDirectoryTag);
  redirect("/onboarding/item");
}

export async function setAcceptingOrders(storeId: string, handle: string, accepting: boolean) {
  await requireUser();
  const supabase = await createUserClient();
  const { error } = await supabase.from("stores").update({ is_accepting_orders: accepting }).eq("id", storeId);
  if (error) throw new Error("Could not update the store");
  updateTag(storeTag(handle));
  updateTag(storeDirectoryTag);
}

/** Shop settings form. RLS + column grants already limit sellers to their own store's editable columns. */
export async function updateStore(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const store = await getMyStore();
  if (!store) return fail("Create your shop first");

  const parsed = updateStoreSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please fix the highlighted fields", z.flattenError(parsed.error).fieldErrors);
  const { name, category, city, whatsapp, tagline, story, theme, logoPath } = parsed.data;
  // A logo must be a file this store uploaded into its own folder.
  if (logoPath && !logoPath.startsWith(`${store.id}/`)) return fail("That logo can't be used");

  const supabase = await createUserClient();
  const { error } = await supabase
    .from("stores")
    .update({
      name,
      category,
      city,
      whatsapp_e164: whatsapp,
      tagline: tagline || null, // the shared tagline rule lets "" through
      story,
      theme,
      logo_path: logoPath,
    })
    .eq("id", store.id);
  if (error) return fail("Could not save your changes. Please try again.");

  updateTag(storeTag(store.handle));
  updateTag(storeDirectoryTag);
  return ok(undefined);
}
