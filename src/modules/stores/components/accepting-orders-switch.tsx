"use client";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { cx } from "@/lib/cx";
import { setAcceptingOrders } from "../actions";

/**
 * "Taking orders" on/off. Pill style for the phone header, card style for the desktop sidebar.
 * Optimistic, then refreshes server data; rolls back if the action fails.
 */
export function AcceptingOrdersSwitch({
  storeId,
  handle,
  accepting,
  variant = "pill",
}: {
  storeId: string;
  handle: string;
  accepting: boolean;
  variant?: "pill" | "card";
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [on, setOn] = useOptimistic(accepting);

  function toggle() {
    start(async () => {
      setOn(!on);
      try {
        await setAcceptingOrders(storeId, handle, !on);
        router.refresh();
      } catch {
        // optimistic value reverts automatically when the transition ends
      }
    });
  }

  const label = on ? "Taking orders" : "Shop paused";
  const track = (
    <span
      className={cx(
        "flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors",
        on ? "bg-brand justify-end" : "bg-line justify-start",
      )}
    >
      <span className="bg-surface size-5 rounded-full shadow-sm" />
    </span>
  );

  if (variant === "card") {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-busy={pending}
        onClick={toggle}
        className="bg-cream hover:bg-line/60 flex w-full items-center justify-between gap-3 rounded-2xl p-3.5 text-left transition-colors"
      >
        <span>
          <span className="text-label-md block">{label}</span>
          <span className={cx("block text-xs", on ? "text-brand" : "text-ink-soft")}>
            {on ? "Buyers can order now" : "Buyers can look, not order"}
          </span>
        </span>
        {track}
      </button>
    );
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-busy={pending}
      onClick={toggle}
      className="bg-surface border-line shadow-card flex min-h-12 shrink-0 items-center gap-2 rounded-full border pr-2 pl-3.5 transition active:scale-95"
    >
      <span className={cx("text-label-md whitespace-nowrap", on ? "text-brand" : "text-ink-soft")}>{label}</span>
      {track}
    </button>
  );
}
