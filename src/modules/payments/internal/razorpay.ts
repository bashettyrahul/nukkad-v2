import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { CreatePaymentLinkInput, PaymentEvent, PaymentLink, PaymentProvider } from "../provider";

/**
 * Razorpay Payment Links adapter (UPI, cards, netbanking on one hosted page).
 * Not used for store checkout on Nukkad's own keys (ADR 0004); kept for seller-owned accounts later
 * and to settle payment links created before Stage 3.
 * Docs: https://razorpay.com/docs/api/payments/payment-links/
 * Uses fetch rather than the SDK to stay small and edge-friendly.
 */
export class RazorpayProvider implements PaymentProvider {
  readonly name = "razorpay" as const;

  constructor(
    private readonly keyId: string,
    private readonly keySecret: string,
    private readonly webhookSecret: string,
  ) {}

  async createPaymentLink(input: CreatePaymentLinkInput): Promise<PaymentLink> {
    const res = await fetch("https://api.razorpay.com/v1/payment_links", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${this.keyId}:${this.keySecret}`).toString("base64")}`,
      },
      body: JSON.stringify({
        amount: input.amountPaise,
        currency: "INR",
        reference_id: input.shortCode,
        description: input.description.slice(0, 2048),
        customer: { name: input.customer.name, contact: input.customer.phoneE164 },
        notify: { sms: false, email: false },
        reminder_enable: false,
        notes: { order_id: input.orderId },
        ...(input.callbackUrl ? { callback_url: input.callbackUrl, callback_method: "get" } : {}),
      }),
    });
    if (!res.ok) throw new Error(`Razorpay payment link failed: ${res.status}`);
    const body = (await res.json()) as { id: string; short_url: string };
    return { providerRef: body.id, url: body.short_url };
  }

  verifyWebhook(rawBody: string, signature: string | null): boolean {
    return verifyRazorpaySignature(rawBody, signature, this.webhookSecret);
  }

  parseWebhook(rawBody: string, eventIdHeader: string | null): PaymentEvent {
    const body = JSON.parse(rawBody) as {
      event: string;
      payload?: {
        payment_link?: { entity?: { id: string; amount_paid?: number; notes?: { order_id?: string } } };
        payment?: { entity?: { amount?: number } };
      };
    };
    const eventId = eventIdHeader ?? `${body.event}:${body.payload?.payment_link?.entity?.id ?? "unknown"}`;
    const link = body.payload?.payment_link?.entity;
    if (body.event === "payment_link.paid" && link) {
      return {
        kind: "paid",
        eventId,
        eventType: body.event,
        providerRef: link.id,
        orderId: link.notes?.order_id ?? null,
        amountPaise: toPaise(link.amount_paid ?? body.payload?.payment?.entity?.amount),
      };
    }
    if ((body.event === "payment_link.expired" || body.event === "payment_link.cancelled") && link) {
      return {
        kind: "failed",
        eventId,
        eventType: body.event,
        providerRef: link.id,
        orderId: link.notes?.order_id ?? null,
      };
    }
    return { kind: "ignored", eventId, eventType: body.event };
  }
}

function toPaise(v: unknown): number | null {
  return typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null;
}

/** HMAC-SHA256 of the raw body with the webhook secret, compared in constant time. */
export function verifyRazorpaySignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature || !secret) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
