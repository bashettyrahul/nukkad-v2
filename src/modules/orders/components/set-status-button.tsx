"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import type { OrderStatus } from "@/lib/supabase/database.types";
import { updateOrderStatus } from "../actions";

const looks = {
  primary: "bg-brand text-white shadow-card hover:bg-brand-strong",
  quiet: "bg-cream text-brand hover:bg-line/60",
  danger: "text-danger hover:bg-danger-soft",
} as const;

/** Moves an order to `status` with the existing action, then refreshes server data. */
export function SetStatusButton({
  orderId,
  status,
  children,
  look = "primary",
  confirmText,
  className,
}: {
  orderId: string;
  status: OrderStatus;
  children: ReactNode;
  look?: keyof typeof looks;
  /** Ask before doing it (e.g. cancelling). */
  confirmText?: string;
  className?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <button
      type="button"
      disabled={pending}
      aria-busy={pending}
      title={error ?? undefined}
      onClick={() => {
        if (confirmText && !window.confirm(confirmText)) return;
        start(async () => {
          const res = await updateOrderStatus({ orderId, status });
          if (res.ok) {
            setError(null);
            router.refresh();
          } else setError(res.error);
        });
      }}
      className={cx(
        "text-label-md flex items-center justify-center gap-1.5 rounded-xl px-4 transition active:scale-[0.98] disabled:opacity-60",
        error ? "bg-danger text-white" : looks[look],
        className,
      )}
    >
      {pending ? "Saving…" : error ? "Try again" : children}
    </button>
  );
}
