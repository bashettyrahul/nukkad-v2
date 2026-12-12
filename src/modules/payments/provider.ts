/**
 * Payment provider contract. The rest of the app depends on this interface,
 * never on Razorpay directly, so adding Cashfree or PhonePe is one new adapter.
 */
export type CreatePaymentLinkInput = {
  orderId: string;
  shortCode: string;
  amountPaise: number;
  description: string;
  customer: { name: string; phoneE164: string };
  callbackUrl?: string;
};

export type PaymentLink = { providerRef: string; url: string };

export type PaymentEvent =
  | {
      kind: "paid";
      eventId: string;
      eventType: string;
      providerRef: string;
      orderId: string | null;
      /** Amount the provider says was paid; checked against our record before marking paid. */
      amountPaise: number | null;
    }
  | { kind: "failed"; eventId: string; eventType: string; providerRef: string; orderId: string | null }
  | { kind: "ignored"; eventId: string; eventType: string };

export interface PaymentProvider {
  readonly name: "razorpay" | "cashfree";
  createPaymentLink(input: CreatePaymentLinkInput): Promise<PaymentLink>;
  verifyWebhook(rawBody: string, signature: string | null): boolean;
  parseWebhook(rawBody: string, eventIdHeader: string | null): PaymentEvent;
}
