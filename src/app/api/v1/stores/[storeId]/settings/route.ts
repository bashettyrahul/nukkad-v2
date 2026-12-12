import { z } from "zod";
import { ApiError, apiData, apiHandler, readJson } from "@/lib/api";
import { requireApiAuth } from "@/modules/auth/dal";
import { storeSettingsSchema } from "@/modules/stores/schemas";
import { getStoreSettings, requireStoreRole, saveStoreSettings } from "@/modules/stores/service";

type Ctx = RouteContext<"/api/v1/stores/[storeId]/settings">;

async function storeIdFrom(ctx: Ctx) {
  const { storeId } = await ctx.params;
  if (!z.uuid().safeParse(storeId).success) throw new ApiError("not_found", "Store not found");
  return storeId;
}

/** GET /api/v1/stores/{storeId}/settings: payment settings. Any member. */
export const GET = apiHandler("GET /stores/:id/settings", async (request, ctx: Ctx) => {
  const storeId = await storeIdFrom(ctx);
  const { supabase } = await requireApiAuth(request);
  await requireStoreRole(supabase, storeId, "staff");
  return apiData(await getStoreSettings(supabase, storeId));
});

/** PUT /api/v1/stores/{storeId}/settings: UPI ID and accepted payment methods. Managers and owners. */
export const PUT = apiHandler("PUT /stores/:id/settings", async (request, ctx: Ctx) => {
  const storeId = await storeIdFrom(ctx);
  const { supabase } = await requireApiAuth(request);
  await requireStoreRole(supabase, storeId, "manager");
  const body = await readJson(request, storeSettingsSchema);
  await saveStoreSettings(supabase, storeId, body);
  return apiData(await getStoreSettings(supabase, storeId));
});
