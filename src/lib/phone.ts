/**
 * Normalises Indian mobile numbers to E.164 (+91XXXXXXXXXX).
 * Accepts "98765 43210", "+91-9876543210", "09876543210", "919876543210".
 */
export function toIndianE164(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  let local: string;
  if (digits.length === 10) local = digits;
  else if (digits.length === 11 && digits.startsWith("0")) local = digits.slice(1);
  else if (digits.length === 12 && digits.startsWith("91")) local = digits.slice(2);
  else return null;
  return /^[6-9]\d{9}$/.test(local) ? `+91${local}` : null;
}

/** wa.me expects the number without "+". */
export function e164ToWaNumber(e164: string): string {
  return e164.replace(/^\+/, "");
}
