import { z } from "zod";
import { ApiError, apiData, apiHandler, readJson } from "@/lib/api";
import { StoreRole } from "@/lib/contracts/v1";
import { requireApiAuth } from "@/modules/auth/dal";
import { changeMemberRole, removeMember } from "@/modules/stores/service";

type Ctx = RouteContext<"/api/v1/stores/[storeId]/members/[userId]">;

async function idsFrom(ctx: Ctx) {
  const { storeId, userId } = await ctx.params;
  if (!z.uuid().safeParse(storeId).success || !z.uuid().safeParse(userId).success) {
    throw new ApiError("not_found", "Member not found");
  }
  return { storeId, userId };
}

/** PATCH /api/v1/stores/{storeId}/members/{userId}: change role. Owners only; the last owner stays. Audited. */
export const PATCH = apiHandler("PATCH /stores/:id/members/:userId", async (request, ctx: Ctx) => {
  const { storeId, userId } = await idsFrom(ctx);
  const { supabase } = await requireApiAuth(request);
  const { role } = await readJson(request, z.object({ role: StoreRole }));
  await changeMemberRole(supabase, storeId, userId, role);
  return apiData({ userId, role });
});

/** DELETE /api/v1/stores/{storeId}/members/{userId}: owners remove anyone; members may leave. Audited. */
export const DELETE = apiHandler("DELETE /stores/:id/members/:userId", async (request, ctx: Ctx) => {
  const { storeId, userId } = await idsFrom(ctx);
  const { supabase } = await requireApiAuth(request);
  await removeMember(supabase, storeId, userId);
  return apiData({ userId, removed: true });
});
