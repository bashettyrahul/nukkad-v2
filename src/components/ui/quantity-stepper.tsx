"use client";
import { Minus, Plus } from "lucide-react";
import { cx } from "@/lib/cx";

/** − n + control. `size="md"` fills a card's action slot; `sm` sits inside list rows. */
export function QuantityStepper({
  value,
  onChange,
  label,
  max = 999,
  size = "md",
  className,
}: {
  value: number;
  onChange: (next: number) => void;
  /** Item name, for screen-reader labels. */
  label: string;
  max?: number;
  size?: "sm" | "md";
  className?: string;
}) {
  const btn = cx(
    "bg-surface text-brand shadow-card flex items-center justify-center rounded-lg transition active:scale-90 disabled:opacity-40",
    size === "md" ? "size-9" : "size-8",
  );
  return (
    <div
      className={cx(
        "bg-cream border-line flex items-center justify-between gap-1 rounded-xl border p-1",
        size === "md" ? "h-11 w-full" : "h-10",
        className,
      )}
      aria-live="polite"
    >
      <button type="button" className={btn} onClick={() => onChange(value - 1)} aria-label={`Remove one ${label}`}>
        <Minus className="size-4" strokeWidth={2.5} />
      </button>
      <span
        className={cx("text-ink text-center font-bold tabular-nums", size === "md" ? "min-w-8" : "min-w-6 text-sm")}
      >
        {value}
      </span>
      <button
        type="button"
        className={btn}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Add one more ${label}`}
      >
        <Plus className="size-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}
