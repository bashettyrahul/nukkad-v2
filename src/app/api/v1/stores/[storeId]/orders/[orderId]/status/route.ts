import { z } from "zod";
import { ApiError, apiData, apiHandler, readJson } from "@/lib/api";
import { ChangeOrderStatusRequest } from "@/lib/contracts/v1";
import { requireApiAuth } from "@/modules/auth/dal";
import { applyOrderActionInStore } from "@/modules/orders/service";

/**
 * POST /api/v1/stores/{storeId}/orders/{orderId}/status  { "to": "confirmed" | "fulfilled" | "cancelled" }
 * Goes through set_order_status(): pending → confirmed → fulfilled, or cancelled. 409 invalid_transition otherwise.
 */
export const POST = apiHandler(
  "POST /stores/:id/orders/:orderId/status",
  async (request, ctx: RouteContext<"/api/v1/stores/[storeId]/orders/[orderId]/status">) => {
    const { storeId, orderId } = await ctx.params;
    if (!z.uuid().safeParse(storeId).success || !z.uuid().safeParse(orderId).success) {
      throw new ApiError("not_found", "Order not found");
    }
    const { user, supabase } = await requireApiAuth(request);
    const { to, note } = await readJson(request, ChangeOrderStatusRequest);
    await applyOrderActionInStore(supabase, user.id, storeId, orderId, to, note);
    return apiData({ orderId, status: to });
  },
);
