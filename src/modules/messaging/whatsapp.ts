import { formatINR } from "@/lib/money";
import { e164ToWaNumber } from "@/lib/phone";

/**
 * WhatsApp click-to-chat. Pure functions so they are trivially testable.
 * Phase 2 adds a `Messenger` backed by the WhatsApp Business Cloud API for
 * automated confirmations; the order flow will not change.
 */
export type OrderMessageInput = {
  storeName: string;
  shortCode: string;
  items: { name: string; quantity: number; unitPricePaise: number }[];
  totalPaise: number;
  buyer: { name: string; area?: string | null; city?: string | null };
  note?: string | null;
  paymentUrl?: string | null;
};

export function buildOrderMessage(o: OrderMessageInput): string {
  const lines = [
    `Hi ${o.storeName}! New order #${o.shortCode}`,
    "",
    ...o.items.map((i) => `• ${i.name} × ${i.quantity} — ${formatINR(i.unitPricePaise * i.quantity)}`),
    "",
    `*Total: ${formatINR(o.totalPaise)}*`,
    "",
    `Name: ${o.buyer.name}`,
  ];
  const place = [o.buyer.area, o.buyer.city].filter(Boolean).join(", ");
  if (place) lines.push(`Area: ${place}`);
  if (o.note) lines.push(`Note: ${o.note}`);
  if (o.paymentUrl) lines.push("", `Paid / pay here: ${o.paymentUrl}`);
  lines.push("", "_Sent via Nukkad_");
  return lines.join("\n");
}

export function whatsappLink(toE164: string, text: string): string {
  return `https://wa.me/${e164ToWaNumber(toE164)}?text=${encodeURIComponent(text)}`;
}
