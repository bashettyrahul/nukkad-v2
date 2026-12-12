import { z } from "zod";
import { toIndianE164 } from "@/lib/phone";

export const cartItemSchema = z.object({
  productId: z.uuid(),
  quantity: z.number().int().min(1).max(999),
});

export const placeOrderSchema = z.object({
  storeHandle: z.string().min(3).max(30),
  items: z.array(cartItemSchema).min(1).max(50),
  buyer: z.object({
    name: z.string().trim().min(1, "Enter your name").max(120),
    phone: z.string().transform((v, ctx) => {
      const e164 = toIndianE164(v);
      if (!e164) {
        ctx.addIssue({ code: "custom", message: "Enter a 10-digit mobile number" });
        return z.NEVER;
      }
      return e164;
    }),
    area: z.string().trim().max(160).optional().default(""),
    city: z.string().trim().max(80).optional().default(""),
  }),
  note: z.string().trim().max(1000).optional().default(""),
  /** Omitted: UPI if the store takes it, else cash on delivery. Gateway is never chosen by buyers. */
  paymentMethod: z.enum(["upi_direct", "cod"]).optional(),
});

export type PlaceOrderInput = z.input<typeof placeOrderSchema>;

/**
 * What the seller sees as an order's step. The database keeps order status and payment apart
 * (status: pending → confirmed → fulfilled, or cancelled; payment_status: unpaid → paid), and the
 * dashboard shows "Paid" for a confirmed order whose money has arrived.
 */
export const ORDER_STAGES = ["pending", "confirmed", "paid", "fulfilled", "cancelled"] as const;
export type OrderStage = (typeof ORDER_STAGES)[number];

export function orderStage(o: { status: string; payment_status?: string | null }): OrderStage {
  if (o.status === "confirmed" && o.payment_status === "paid") return "paid";
  if (o.status === "paid") return "paid"; // legacy rows, converted by migration 20261212000200
  return (ORDER_STAGES as readonly string[]).includes(o.status) ? (o.status as OrderStage) : "pending";
}

/** A seller action on an order. "paid" records the money received; the rest move the status. */
export const updateStatusSchema = z.object({
  orderId: z.uuid(),
  status: z.enum(["confirmed", "paid", "fulfilled", "cancelled"]),
  note: z.string().trim().max(500).optional(),
});

export type OrderAction = z.infer<typeof updateStatusSchema>["status"];

/** Database error codes raised by set_order_status() and mark_order_paid(). */
export const ORDER_UPDATE_ERRORS: Record<string, string> = {
  order_not_found: "Order not found.",
  invalid_transition: "This order can't move to that step.",
  gateway_payments_are_confirmed_by_webhook: "Online payments are confirmed automatically.",
};

/** Database error codes raised by place_order(), mapped to buyer-facing messages. */
export const PLACE_ORDER_ERRORS: Record<string, string> = {
  store_not_found: "This store is not available.",
  store_paused: "This store is not taking orders right now.",
  product_unavailable: "One of the items is no longer available. Please refresh.",
  out_of_stock: "One of the items just sold out.",
  invalid_items: "Your cart is empty.",
  invalid_quantity: "Please check the quantities in your cart.",
  payment_method_unavailable: "This shop doesn't take that payment method.",
};
