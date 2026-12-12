import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { RazorpayProvider, verifyRazorpaySignature } from "./razorpay";

const secret = "whsec_test";
const body = JSON.stringify({
  event: "payment_link.paid",
  payload: { payment_link: { entity: { id: "plink_123", amount_paid: 40000, notes: { order_id: "order-uuid" } } } },
});
const sign = (b: string) => createHmac("sha256", secret).update(b).digest("hex");

describe("Razorpay webhooks", () => {
  it("accepts a correctly signed body", () => {
    expect(verifyRazorpaySignature(body, sign(body), secret)).toBe(true);
  });

  it("rejects tampered bodies, missing and wrong signatures", () => {
    expect(verifyRazorpaySignature(body + " ", sign(body), secret)).toBe(false);
    expect(verifyRazorpaySignature(body, null, secret)).toBe(false);
    expect(verifyRazorpaySignature(body, "deadbeef", secret)).toBe(false);
  });

  it("maps payment_link.paid to a paid event", () => {
    const p = new RazorpayProvider("k", "s", secret);
    expect(p.parseWebhook(body, "evt_1")).toEqual({
      kind: "paid",
      eventId: "evt_1",
      eventType: "payment_link.paid",
      providerRef: "plink_123",
      orderId: "order-uuid",
      amountPaise: 40000,
    });
  });
});
