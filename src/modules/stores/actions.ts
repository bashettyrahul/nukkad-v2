"use server";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, type FormState } from "@/lib/result";
import { createUserClient } from "@/lib/supabase/server";
import { requireUser } from "@/modules/auth/dal";
import { createStoreSchema } from "./schemas";
import { storeTag } from "./tags";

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
  redirect("/dashboard");
}

export async function setAcceptingOrders(storeId: string, handle: string, accepting: boolean) {
  await requireUser();
  const supabase = await createUserClient();
  const { error } = await supabase.from("stores").update({ is_accepting_orders: accepting }).eq("id", storeId);
  if (error) throw new Error("Could not update the store");
  updateTag(storeTag(handle));
}
