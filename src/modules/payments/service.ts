import "server-only";
import { publicEnv, serverEnv } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/admin";
import { RazorpayProvider } from "./internal/razorpay";
import type { PaymentProvider } from "./provider";

/** Returns the configured provider, or null when payments are not set up (WhatsApp-only mode). */
export function getPaymentProvider(): PaymentProvider | null {
  const env = serverEnv();
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET || !env.RAZORPAY_WEBHOOK_SECRET) return null;
  return new RazorpayProvider(env.RAZORPAY_KEY_ID, env.RAZORPAY_KEY_SECRET, env.RAZORPAY_WEBHOOK_SECRET);
}

/**
 * Creates a UPI payment link for an order and records it.
 * Never blocks the order: if the provider fails, the buyer still reaches WhatsApp.
 */
export async function createPaymentLinkForOrder(input: {
  orderId: string;
  shortCode: string;
  amountPaise: number;
  storeName: string;
  buyer: { name: string; phoneE164: string };
}): Promise<string | null> {
  const provider = getPaymentProvider();
  if (!provider || input.amountPaise <= 0) return null;
  try {
    const link = await provider.createPaymentLink({
      orderId: input.orderId,
      shortCode: input.shortCode,
      amountPaise: input.amountPaise,
      description: `Order #${input.shortCode} at ${input.storeName}`,
      customer: input.buyer,
      callbackUrl: `${publicEnv.NEXT_PUBLIC_SITE_URL}/order/${input.shortCode}`,
    });
    const { error } = await createServiceClient().from("payments").insert({
      order_id: input.orderId,
      provider: provider.name,
      provider_ref: link.providerRef,
      amount_paise: input.amountPaise,
      payment_url: link.url,
    });
    if (error) console.error("payment record insert failed", error);
    return link.url;
  } catch (e) {
    console.error("payment link creation failed", e);
    return null;
  }
}

/**
 * Processes a verified webhook exactly once: the unique (provider, event_id)
 * row in payment_events makes retries from the provider harmless.
 */
export async function handlePaymentWebhook(provider: PaymentProvider, rawBody: string, eventIdHeader: string | null) {
  const event = provider.parseWebhook(rawBody, eventIdHeader);
  const db = createServiceClient();

  const { error: dupError } = await db.from("payment_events").insert({
    provider: provider.name,
    event_id: event.eventId,
    event_type: event.eventType,
    payload: JSON.parse(rawBody),
  });
  if (dupError?.code === "23505") return { status: "duplicate" as const };
  if (dupError) throw dupError;
  if (event.kind === "ignored") return { status: "ignored" as const };

  const status = event.kind === "paid" ? "paid" : "failed";
  const { data: payment, error } = await db
    .from("payments")
    .update({ status })
    .eq("provider", provider.name)
    .eq("provider_ref", event.providerRef)
    .select("order_id")
    .maybeSingle();
  if (error) throw error;

  if (event.kind === "paid" && payment) {
    await db
      .from("orders")
      .update({ status: "paid" })
      .eq("id", payment.order_id)
      .in("status", ["pending", "confirmed"]);
  }
  return { status: "processed" as const };
}
