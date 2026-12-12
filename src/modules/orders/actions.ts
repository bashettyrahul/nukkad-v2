"use server";
import { z } from "zod";
import { fail, issuesToFieldErrors, ok, type ActionResult } from "@/lib/result";
import { createUserClient } from "@/lib/supabase/server";
import { requireUser } from "@/modules/auth/dal";
import { headers } from "next/headers";
import { log } from "@/lib/log";
import { placeOrderSchema, updateStatusSchema, type PlaceOrderInput } from "./schemas";
import { applyOrderAction, OrderError, placeOrderForBuyer, type PlacedOrderResult } from "./service";

export type PlaceOrderResult = PlacedOrderResult;

/**
 * Buyer checkout. Public (no login), so everything is validated here, prices and totals are
 * computed in Postgres, and requests are rate limited per IP and per store.
 * Returns the WhatsApp link to open.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<ActionResult<PlaceOrderResult>> {
  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) return fail("Please check your details", issuesToFieldErrors(parsed.error.issues));

  try {
    return ok(await placeOrderForBuyer(parsed.data, await headers()));
  } catch (e) {
    if (e instanceof OrderError) return fail(e.message);
    log.error("orders.place_failed", { error: e });
    return fail("Could not place the order. Please try again.");
  }
}

/** Seller moves an order forward (confirm, mark paid, deliver, cancel). Rules live in Postgres. */
export async function updateOrderStatus(input: z.input<typeof updateStatusSchema>): Promise<ActionResult> {
  await requireUser();
  const parsed = updateStatusSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid status");
  try {
    await applyOrderAction(await createUserClient(), parsed.data.orderId, parsed.data.status, parsed.data.note);
    return ok(undefined);
  } catch (e) {
    if (e instanceof OrderError) return fail(e.message);
    log.error("orders.update_failed", { error: e });
    return fail("Could not update the order");
  }
}
