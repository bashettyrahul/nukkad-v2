import { z } from "zod";
import { ApiError, apiData, apiHandler } from "@/lib/api";
import { requireApiAuth } from "@/modules/auth/dal";
import { listStoreMembers, requireStoreRole } from "@/modules/stores/service";

/**
 * GET /api/v1/stores/{storeId}/members: who manages the store. Owners only.
 * Inviting by email (POST) needs the auth admin API and an invite email; it ships with the
 * members screen in Stage 4.
 */
export const GET = apiHandler(
  "GET /stores/:id/members",
  async (request, ctx: RouteContext<"/api/v1/stores/[storeId]/members">) => {
    const { storeId } = await ctx.params;
    if (!z.uuid().safeParse(storeId).success) throw new ApiError("not_found", "Store not found");
    const { supabase } = await requireApiAuth(request);
    await requireStoreRole(supabase, storeId, "owner");
    return apiData(await listStoreMembers(supabase, storeId));
  },
);
