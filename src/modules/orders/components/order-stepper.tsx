import { Check } from "lucide-react";
import { cx } from "@/lib/cx";
import type { OrderStatus } from "@/lib/supabase/database.types";

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "pending", label: "New" },
  { status: "confirmed", label: "Confirmed" },
  { status: "paid", label: "Paid" },
  { status: "fulfilled", label: "Delivered" },
];

/** New → Confirmed → Paid → Delivered. Cancelled orders show a banner instead. */
export function OrderStepper({ status }: { status: OrderStatus }) {
  if (status === "cancelled") {
    return (
      <div className="bg-danger-soft text-danger rounded-card p-4 text-sm font-semibold">This order was cancelled.</div>
    );
  }
  const current = STEPS.findIndex((s) => s.status === status);
  return (
    <div className="border-line bg-surface shadow-card rounded-card border px-4 py-5">
      <ol className="relative flex items-start justify-between">
        <span className="bg-line absolute top-4 right-6 left-6 h-1 rounded-full" aria-hidden />
        <span
          className="bg-brand absolute top-4 left-6 h-1 rounded-full transition-[width]"
          style={{ width: `calc((100% - 3rem) * ${current / (STEPS.length - 1)})` }}
          aria-hidden
        />
        {STEPS.map((s, i) => {
          const done = i < current;
          const now = i === current;
          return (
            <li key={s.status} className="relative z-10 flex w-12 flex-col items-center gap-1.5">
              <span
                className={cx(
                  "flex size-8 items-center justify-center rounded-full",
                  done && "bg-brand text-white",
                  now && "bg-brand ring-brand-soft text-white ring-4",
                  !done && !now && "bg-cream border-line border",
                )}
                aria-current={now ? "step" : undefined}
              >
                {done || now ? (
                  <Check className="size-4" strokeWidth={3} />
                ) : (
                  <span className="bg-line size-2 rounded-full" />
                )}
              </span>
              <span className={cx("text-label-sm whitespace-nowrap", done || now ? "text-brand" : "text-ink-soft")}>
                {s.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
