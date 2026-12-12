import "server-only";
import { ApiError, clientIp } from "@/lib/api";
import type { createUserClient } from "@/lib/supabase/server";
import { upiIntentUrl } from "@/lib/upi";
import { buildOrderMessage, whatsappLink } from "@/modules/messaging/whatsapp";
import { RATE_LIMITS, rateLimit } from "@/modules/platform/service";
import { OrderRejectedError, placeOrderInDb } from "./internal/place-order";
import { ORDER_UPDATE_ERRORS, type OrderAction, type placeOrderSchema } from "./schemas";
import type { z } from "zod";

/**
 * Order logic shared by Server Actions (web) and /api/v1 route handlers (mobile, integrations).
 * Prices, totals and payment rules live in Postgres (place_order, set_order_status, mark_order_paid).
 */

export class OrderError extends Error {
  constructor(
    readonly code: "rejected" | "rate_limited" | "not_found" | "invalid_transition",
    message: string,
  ) {
    super(message);
  }
}

export type PlacedOrderResult = {
  shortCode: string;
  totalPaise: number;
  whatsappUrl: string;
  paymentMethod: "upi_direct" | "cod" | "manual" | "gateway";
  /** `upi://pay` link to the seller's own UPI ID, when the buyer pays by UPI. */
  upiIntentUrl: string | null;
};

/** Buyer checkout. Rate limited per IP and per store (finding V4). Input must already be parsed. */
export async function placeOrderForBuyer(
  input: z.output<typeof placeOrderSchema>,
  requestHeaders: Headers,
): Promise<PlacedOrderResult> {
  const ip = clientIp(requestHeaders);
  const [ipOk, storeOk] = await Promise.all([
    rateLimit(`checkout:ip:${ip}`, RATE_LIMITS.checkoutPerIp),
    rateLimit(`checkout:store:${input.storeHandle}`, RATE_LIMITS.checkoutPerStore),
  ]);
  if (!ipOk || !storeOk) throw new OrderError("rate_limited", "Too many orders right now. Please wait a few minutes.");

  let order;
  try {
    order = await placeOrderInDb(input);
  } catch (e) {
    if (e instanceof OrderRejectedError) throw new OrderError("rejected", e.message);
    throw e;
  }

  const text = buildOrderMessage({
    storeName: order.storeName,
    shortCode: order.shortCode,
    items: order.items,
    totalPaise: order.totalPaise,
    buyer: input.buyer,
    note: input.note,
    paymentMethod: order.paymentMethod,
    upiVpa: order.upiVpa,
  });
  return {
    shortCode: order.shortCode,
    totalPaise: order.totalPaise,
    whatsappUrl: whatsappLink(order.storeWhatsapp, text),
    paymentMethod: order.paymentMethod,
    upiIntentUrl:
      order.paymentMethod === "upi_direct" && order.upiVpa && order.totalPaise > 0
        ? upiIntentUrl({
            vpa: order.upiVpa,
            payeeName: order.storeName,
            amountPaise: order.totalPaise,
            note: `Order ${order.shortCode}`,
          })
        : null,
  };
}

type UserClient = Pick<Awaited<ReturnType<typeof createUserClient>>, "rpc">;

/**
 * A store member moves an order forward. "paid" records money received (UPI direct, COD, manual);
 * other actions change the status through the state machine. `supabase` must act as the member.
 */
export async function applyOrderAction(supabase: UserClient, orderId: string, action: OrderAction, note?: string) {
  const { error } =
    action === "paid"
      ? await supabase.rpc("mark_order_paid", { p_order_id: orderId, p_note: note ?? null })
      : await supabase.rpc("set_order_status", { p_order_id: orderId, p_to: action, p_note: note ?? null });
  if (!error) return;
  const code = Object.keys(ORDER_UPDATE_ERRORS).find((c) => error.message.includes(c));
  if (code === "order_not_found") throw new OrderError("not_found", ORDER_UPDATE_ERRORS[code]);
  if (code) throw new OrderError("invalid_transition", ORDER_UPDATE_ERRORS[code]);
  throw error;
}

/**
 * /api/v1 version of applyOrderAction: the order must belong to `storeId` (from the URL) and the
 * caller must be a member of that store. Errors become ApiErrors with stable codes.
 */
export async function applyOrderActionInStore(
  supabase: UserClient & Pick<Awaited<ReturnType<typeof createUserClient>>, "from">,
  userId: string,
  storeId: string,
  orderId: string,
  action: OrderAction,
  note?: string,
) {
  if (!(await rateLimit(`seller:${userId}`, RATE_LIMITS.sellerWritesPerUser))) {
    throw new ApiError("rate_limited", "Too many changes. Try again in a minute.");
  }
  const { data, error } = await supabase
    .from("orders")
    .select("id")
    .eq("id", orderId)
    .eq("store_id", storeId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiError("not_found", "Order not found");
  try {
    await applyOrderAction(supabase, orderId, action, note);
  } catch (e) {
    if (e instanceof OrderError) {
      throw new ApiError(e.code === "not_found" ? "not_found" : "invalid_transition", e.message);
    }
    throw e;
  }
}

/** Maps checkout errors to /api/v1 errors. */
export function toApiError(e: unknown): unknown {
  if (!(e instanceof OrderError)) return e;
  if (e.code === "rate_limited") return new ApiError("rate_limited", e.message);
  if (e.code === "rejected") return new ApiError("conflict", e.message);
  return new ApiError("not_found", e.message);
}
