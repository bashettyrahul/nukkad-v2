"use client";
import { Check, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cx } from "@/lib/cx";
import { updateOrderStatus } from "../actions";

/** One-tap "Confirm" for a new order. Uses the existing status action, then refreshes the page data. */
export function ConfirmOrderButton({ orderId, size = "md" }: { orderId: string; size?: "sm" | "md" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const [error, setError] = useState(false);

  const base = cx(
    "text-label-md flex shrink-0 items-center justify-center gap-1.5 transition active:scale-95",
    size === "md" ? "h-12 rounded-xl px-4" : "h-9 rounded-full px-3.5",
  );

  if (done) {
    return (
      <span className={cx(base, "bg-brand-soft text-brand-strong")}>
        <CheckCircle2 className="size-4" /> Confirmed
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={pending}
      title={error ? "Couldn't confirm. Try again." : undefined}
      onClick={() =>
        start(async () => {
          const res = await updateOrderStatus({ orderId, status: "confirmed" });
          if (res.ok) {
            setDone(true);
            router.refresh();
          } else setError(true);
        })
      }
      className={cx(
        base,
        "shadow-card text-white disabled:opacity-60",
        error ? "bg-danger" : "bg-brand hover:bg-brand-strong",
      )}
    >
      {size === "sm" && <Check className="size-4" />}
      {pending ? "Confirming…" : error ? "Retry" : "Confirm"}
    </button>
  );
}
