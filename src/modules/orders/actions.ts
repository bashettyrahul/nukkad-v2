"use server";
import { z } from "zod";
import { fail, issuesToFieldErrors, ok, type ActionResult } from "@/lib/result";
import { createUserClient } from "@/lib/supabase/server";
import { requireUser } from "@/modules/auth/dal";
import { buildOrderMessage, whatsappLink } from "@/modules/messaging/whatsapp";
import { createPaymentLinkForOrder } from "@/modules/payments/service";
import { OrderRejectedError, placeOrderInDb } from "./internal/place-order";
import { placeOrderSchema, updateStatusSchema, type PlaceOrderInput } from "./schemas";

export type PlaceOrderResult = { shortCode: string; whatsappUrl: string; paymentUrl: string | null };

/**
 * Buyer checkout. Public (no login), so everything is validated here and
 * prices/totals are computed in Postgres. Returns the WhatsApp link to open.
 * TODO(scale): add per-IP rate limiting (Upstash/Vercel KV) before launch.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<ActionResult<PlaceOrderResult>> {
  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) return fail("Please check your details", issuesToFieldErrors(parsed.error.issues));

  try {
    const order = await placeOrderInDb(parsed.data);
    const paymentUrl = await createPaymentLinkForOrder({
      orderId: order.orderId,
      shortCode: order.shortCode,
      amountPaise: order.totalPaise,
      storeName: order.storeName,
      buyer: { name: parsed.data.buyer.name, phoneE164: parsed.data.buyer.phone },
    });
    const text = buildOrderMessage({
      storeName: order.storeName,
      shortCode: order.shortCode,
      items: order.items,
      totalPaise: order.totalPaise,
      buyer: parsed.data.buyer,
      note: parsed.data.note,
      paymentUrl,
    });
    return ok({ shortCode: order.shortCode, whatsappUrl: whatsappLink(order.storeWhatsapp, text), paymentUrl });
  } catch (e) {
    if (e instanceof OrderRejectedError) return fail(e.message);
    console.error("placeOrder failed", e);
    return fail("Could not place the order. Please try again.");
  }
}

/** Seller changes an order's status. RLS + column grants allow only `status` on own orders. */
export async function updateOrderStatus(input: z.input<typeof updateStatusSchema>): Promise<ActionResult> {
  await requireUser();
  const parsed = updateStatusSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid status");
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("orders")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.orderId)
    .select("id");
  if (error || !data?.length) return fail("Could not update the order");
  return ok(undefined);
}
