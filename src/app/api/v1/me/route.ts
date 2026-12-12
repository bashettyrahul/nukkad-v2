import { apiData, apiHandler } from "@/lib/api";
import { requireApiAuth } from "@/modules/auth/dal";
import { listMyStores } from "@/modules/stores/service";

/** GET /api/v1/me: the signed-in seller and the stores they belong to, with their role. */
export const GET = apiHandler("GET /me", async (request) => {
  const { user, supabase } = await requireApiAuth(request);
  return apiData({ id: user.id, email: user.email, stores: await listMyStores(supabase, user.id) });
});
