import { ChevronUp } from "lucide-react";
import type { ReactNode } from "react";
import { formatINR } from "@/lib/money";

/**
 * Floating dark bar pinned above the phone's home indicator: "3 items · ₹730  [Order now →]".
 * The whole bar is one button so it's easy to hit with a thumb.
 */
export function CartBar({
  count,
  totalPaise,
  cta,
  hint = "Tap to see your order",
  disabled,
  onClick,
  className = "",
}: {
  count: number;
  totalPaise: number;
  /** Right-hand pill, e.g. icon + "Order now". */
  cta: ReactNode;
  hint?: string;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <div className={`fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${className}`}>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="bg-ink shadow-float animate-sheet-up mx-auto flex h-16 w-full max-w-xl items-center justify-between gap-3 rounded-2xl pr-2.5 pl-4 text-left text-white transition active:scale-[0.99] disabled:opacity-70"
      >
        <span className="min-w-0">
          <span className="flex items-center gap-2 text-base font-bold">
            <span className="relative flex size-2">
              <span className="bg-whatsapp absolute inline-flex size-full animate-ping rounded-full opacity-60" />
              <span className="bg-whatsapp relative inline-flex size-2 rounded-full" />
            </span>
            {count} item{count === 1 ? "" : "s"} · {formatINR(totalPaise)}
          </span>
          <span className="flex items-center gap-0.5 text-xs text-white/70">
            {hint} <ChevronUp className="size-3.5" />
          </span>
        </span>
        <span className="bg-whatsapp text-ink flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-4 font-bold">
          {cta}
        </span>
      </button>
    </div>
  );
}
