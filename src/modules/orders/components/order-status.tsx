import { StatusPill, type StatusTone } from "@/components/ui/status-pill";
import type { OrderStatus } from "@/lib/supabase/database.types";
import type { OrderAction } from "../schemas";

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

/**
 * The one action that moves an order forward, shown as the main button.
 * Keys are dashboard stages (see orderStage()); "paid" as a target records payment, not a status.
 */
export const NEXT_STEP: Partial<Record<OrderStatus, { status: OrderAction; label: string }>> = {
  pending: { status: "confirmed", label: "Confirm" },
  confirmed: { status: "paid", label: "Mark paid" },
  paid: { status: "fulfilled", label: "Mark delivered" },
};

export const MARK_PAID_STEP = { status: "paid", label: "Mark paid" } as const;
