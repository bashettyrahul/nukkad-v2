import { z } from "zod";
import { ApiError, apiData, apiHandler, readJson } from "@/lib/api";
import { MarkPaidRequest } from "@/lib/contracts/v1";
import { requireApiAuth } from "@/modules/auth/dal";
import { applyOrderActionInStore } from "@/modules/orders/service";

/**
 * POST /api/v1/stores/{storeId}/orders/{orderId}/mark-paid  { "note"?: string }
 * A member confirms money received for UPI direct, COD or manual orders (audited).
 * Gateway payments are confirmed only by a verified webhook.
 */
export const POST = apiHandler(
  "POST /stores/:id/orders/:orderId/mark-paid",
  async (request, ctx: RouteContext<"/api/v1/stores/[storeId]/orders/[orderId]/mark-paid">) => {
    const { storeId, orderId } = await ctx.params;
    if (!z.uuid().safeParse(storeId).success || !z.uuid().safeParse(orderId).success) {
      throw new ApiError("not_found", "Order not found");
    }
    const { user, supabase } = await requireApiAuth(request);
    const { note } = await readJson(request, MarkPaidRequest);
    await applyOrderActionInStore(supabase, user.id, storeId, orderId, "paid", note);
    return apiData({ orderId, paymentStatus: "paid" });
  },
);
