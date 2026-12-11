import { StatusPill, type StatusTone } from "@/components/ui/status-pill";
import type { OrderStatus } from "@/lib/supabase/database.types";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "New",
  confirmed: "Confirmed",
  paid: "Paid",
  fulfilled: "Delivered",
  cancelled: "Cancelled",
};

const TONE: Record<OrderStatus, StatusTone> = {
  pending: "new",
  confirmed: "info",
  paid: "success",
  fulfilled: "done",
  cancelled: "danger",
};

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  return <StatusPill tone={TONE[status]}>{ORDER_STATUS_LABEL[status]}</StatusPill>;
}

/** The one action that moves an order forward, shown as the main button. */
export const NEXT_STEP: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  pending: { status: "confirmed", label: "Confirm" },
  confirmed: { status: "paid", label: "Mark paid" },
  paid: { status: "fulfilled", label: "Mark delivered" },
};
