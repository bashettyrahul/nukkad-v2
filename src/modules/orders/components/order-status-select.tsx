"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { OrderStatus } from "@/lib/supabase/database.types";
import { updateOrderStatus } from "../actions";
import { ORDER_STATUSES } from "../schemas";

const labels: Record<OrderStatus, string> = {
  pending: "New",
  confirmed: "Confirmed",
  paid: "Paid",
  fulfilled: "Delivered",
  cancelled: "Cancelled",
};

export function OrderStatusSelect({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-2">
      <select
        value={value}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value as OrderStatus;
          const previous = value;
          setValue(next);
          start(async () => {
            const res = await updateOrderStatus({ orderId, status: next });
            if (!res.ok) {
              setValue(previous);
              setError(res.error);
            } else {
              setError(null);
              router.refresh();
            }
          });
        }}
        className="border-line rounded-lg border bg-white px-2 py-1 text-sm"
      >
        {ORDER_STATUSES.map((s) => (
          <option key={s} value={s}>
            {labels[s]}
          </option>
        ))}
      </select>
      {error && <span className="text-danger text-xs">{error}</span>}
    </div>
  );
}
