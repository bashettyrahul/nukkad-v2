import type { Paise } from "./money";

/**
 * `upi://pay` intent for paying a seller directly (ADR 0004). Opens the buyer's UPI app with
 * the amount and order code filled in. Nukkad never sees or confirms the money; the seller does.
 * Spec: NPCI UPI Linking Specification (pa = payee VPA, pn = payee name, am = rupees, tn = note).
 */
export function upiIntentUrl(input: { vpa: string; payeeName: string; amountPaise: Paise; note: string }): string {
  const params = new URLSearchParams({
    pa: input.vpa,
    pn: input.payeeName.slice(0, 50),
    am: (input.amountPaise / 100).toFixed(2),
    cu: "INR",
    tn: input.note.slice(0, 80),
  });
  return `upi://pay?${params.toString()}`;
}
