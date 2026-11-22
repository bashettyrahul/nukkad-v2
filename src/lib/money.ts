/**
 * Money is always an integer number of paise (₹1 = 100 paise).
 * Convert to rupees only for display, and from rupees only at the form boundary.
 */
export type Paise = number;

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export function formatINR(paise: Paise): string {
  return inr.format(paise / 100);
}

/** Parses user input like "299", "299.50", "₹1,299" into paise. Returns null if invalid. */
export function rupeesToPaise(input: string | number): Paise | null {
  const cleaned = String(input).replace(/[₹,\s]/g, "");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}
