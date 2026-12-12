import "server-only";
import { log } from "@/lib/log";
import { serverEnv } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/admin";
import { RazorpayProvider } from "./internal/razorpay";
import type { PaymentProvider } from "./provider";

/**
 * Gateway payments (flow A). Store checkout no longer creates payment links on Nukkad's
 * Razorpay account (ADR 0004, finding V1): buyers pay the seller's UPI ID or cash. This module
 * still verifies and settles webhooks for links created before Stage 3, and becomes the
 * seller-owned-account flow later.
 */

/** Returns the configured provider, or null when payments are not set up. */
export function getPaymentProvider(): PaymentProvider | null {
  const env = serverEnv();
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET || !env.RAZORPAY_WEBHOOK_SECRET) return null;
  return new RazorpayProvider(env.RAZORPAY_KEY_ID, env.RAZORPAY_KEY_SECRET, env.RAZORPAY_WEBHOOK_SECRET);
}

export type WebhookOutcome = { status: "duplicate" | "ignored" | "processed" | "unknown_payment" };

/**
 * Processes a verified webhook exactly once (docs/API_SPECIFICATION.md, "Webhook handling"):
 * 1. Record the event; `unique (provider, event_id)` catches retries.
 * 2. If it was recorded before AND processed, stop. If recorded but not processed (an earlier
 *    attempt failed), process it again. This fixes finding V2, where a failed first attempt was
 *    marked duplicate forever.
 * 3. Apply it in one transaction with apply_gateway_payment(), which checks the amount (V3).
 * 4. Set processed_at, or store the error and rethrow so the provider retries.
 */
export async function handlePaymentWebhook(
  provider: PaymentProvider,
  rawBody: string,
  eventIdHeader: string | null,
): Promise<WebhookOutcome> {
  const event = provider.parseWebhook(rawBody, eventIdHeader);
  const db = createServiceClient();

  const { error: insertError } = await db.from("payment_events").insert({
    provider: provider.name,
    event_id: event.eventId,
    event_type: event.eventType,
    payload: JSON.parse(rawBody),
  });
  if (insertError && insertError.code !== "23505") throw insertError;
  if (insertError) {
    const { data: existing, error } = await db
      .from("payment_events")
      .select("processed_at")
      .eq("provider", provider.name)
      .eq("event_id", event.eventId)
      .single();
    if (error) throw error;
    if (existing.processed_at) return { status: "duplicate" };
  }

  const markProcessed = (errorText: string | null) =>
    db
      .from("payment_events")
      .update(errorText ? { error: errorText } : { processed_at: new Date().toISOString(), error: null })
      .eq("provider", provider.name)
      .eq("event_id", event.eventId);

  if (event.kind === "ignored") {
    await markProcessed(null);
    return { status: "ignored" };
  }

  const { data: orderId, error } = await db.rpc("apply_gateway_payment", {
    p_provider: provider.name,
    p_provider_ref: event.providerRef,
    p_kind: event.kind,
    p_amount_paise: event.kind === "paid" ? event.amountPaise : null,
  });
  if (error) {
    await markProcessed(error.message.slice(0, 500));
    // amount_mismatch will not fix itself on retry, but a 500 keeps it visible in the provider's
    // dashboard and our logs; reconciliation (Stage 6) resolves it.
    log.error("payments.webhook_failed", { provider: provider.name, eventType: event.eventType, error });
    throw error;
  }
  await markProcessed(null);
  if (!orderId) {
    log.warn("payments.webhook_unknown_link", { provider: provider.name, eventType: event.eventType });
    return { status: "unknown_payment" };
  }
  return { status: "processed" };
}
