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
});

export type PlaceOrderInput = z.input<typeof placeOrderSchema>;

export const ORDER_STATUSES = ["pending", "confirmed", "paid", "fulfilled", "cancelled"] as const;
export const updateStatusSchema = z.object({
  orderId: z.uuid(),
  status: z.enum(ORDER_STATUSES),
});

/** Database error codes raised by place_order(), mapped to buyer-facing messages. */
export const PLACE_ORDER_ERRORS: Record<string, string> = {
  store_not_found: "This store is not available.",
  store_paused: "This store is not taking orders right now.",
  product_unavailable: "One of the items is no longer available. Please refresh.",
  out_of_stock: "One of the items just sold out.",
  invalid_items: "Your cart is empty.",
  invalid_quantity: "Please check the quantities in your cart.",
};
