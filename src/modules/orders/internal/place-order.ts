import "server-only";
import { createServiceClient } from "@/lib/supabase/admin";
import type { PaymentMethod } from "@/lib/supabase/database.types";
import { PLACE_ORDER_ERRORS } from "../schemas";

export type PlacedOrder = {
  orderId: string;
  shortCode: string;
  totalPaise: number;
  storeWhatsapp: string;
  storeName: string;
  paymentMethod: PaymentMethod;
  upiVpa: string | null;
  items: { name: string; quantity: number; unitPricePaise: number }[];
};

export class OrderRejectedError extends Error {}

/**
 * Calls the transactional `place_order` function with the service role.
 * Inputs must already be validated by the caller (orders/actions.ts).
 */
export async function placeOrderInDb(input: {
  storeHandle: string;
  items: { productId: string; quantity: number }[];
  buyer: { name: string; phone: string; area: string; city: string };
  note: string;
  paymentMethod?: "upi_direct" | "cod";
}): Promise<PlacedOrder> {
  const db = createServiceClient();
  const { data, error } = await db.rpc("place_order", {
    p_store_handle: input.storeHandle,
    p_items: input.items.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
    p_buyer: { name: input.buyer.name, phone_e164: input.buyer.phone, area: input.buyer.area, city: input.buyer.city },
    p_note: input.note,
    p_payment_method: input.paymentMethod ?? null,
  });

  if (error) {
    const known = Object.keys(PLACE_ORDER_ERRORS).find((code) => error.message.includes(code));
    throw new OrderRejectedError(known ? PLACE_ORDER_ERRORS[known] : "Could not place the order. Please try again.");
  }

  const result = data as {
    order_id: string;
    short_code: string;
    total_paise: number;
    store_whatsapp: string;
    store_name: string;
    payment_method: PaymentMethod;
    upi_vpa: string | null;
  };

  const { data: items, error: itemsError } = await db
    .from("order_items")
    .select("product_name, quantity, unit_price_paise")
    .eq("order_id", result.order_id);
  if (itemsError) throw itemsError;

  return {
    orderId: result.order_id,
    shortCode: result.short_code,
    totalPaise: result.total_paise,
    storeWhatsapp: result.store_whatsapp,
    storeName: result.store_name,
    paymentMethod: result.payment_method,
    upiVpa: result.upi_vpa,
    items: items.map((i) => ({ name: i.product_name, quantity: i.quantity, unitPricePaise: i.unit_price_paise })),
  };
}
