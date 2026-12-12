import { ApiError, apiData, apiHandler, readJson } from "@/lib/api";
import { claimIdempotencyKey } from "@/modules/platform/service";
import { placeOrderSchema } from "@/modules/orders/schemas";
import { placeOrderForBuyer, toApiError, type PlacedOrderResult } from "@/modules/orders/service";

/**
 * POST /api/v1/public/orders: buyer checkout for apps and integrations (the web uses a Server Action
 * with the same service). No login. Requires an `Idempotency-Key` header so a retried request
 * never creates a second order; rate limited per IP and per store.
 */
export const POST = apiHandler("POST /public/orders", async (request) => {
  const key = request.headers.get("idempotency-key")?.trim();
  if (!key || key.length < 8 || key.length > 200) {
    throw new ApiError("validation_failed", "Send an Idempotency-Key header (8 to 200 characters)");
  }
  const raw = await request.text();
  const input = await readJson(new Request(request.url, { method: "POST", body: raw }), placeOrderSchema);

  const claim = await claimIdempotencyKey<PlacedOrderResult>("public_orders", key, raw);
  if (claim.kind === "replay") return apiData(claim.response, { status: 201 });
  if (claim.kind === "mismatch") throw new ApiError("conflict", "This Idempotency-Key was used for a different order");
  if (claim.kind === "in_progress") throw new ApiError("conflict", "This order is still being placed. Retry shortly.");

  try {
    const result = await placeOrderForBuyer(input, request.headers);
    await claim.finish(result);
    return apiData(result, { status: 201 });
  } catch (e) {
    await claim.abandon();
    throw toApiError(e);
  }
});
