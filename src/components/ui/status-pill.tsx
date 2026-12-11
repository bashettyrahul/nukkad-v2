import { cx } from "@/lib/cx";

const tones = {
  new: "bg-butter text-ink",
  info: "bg-info-soft text-info",
  success: "bg-brand-soft text-brand-strong",
  done: "bg-cream text-ink-soft",
  danger: "bg-danger-soft text-danger",
} as const;

export type StatusTone = keyof typeof tones;

/** Coloured status label with a dot. Modules map their own states to a tone. */
export function StatusPill({ tone, children, className }: { tone: StatusTone; children: string; className?: string }) {
  return (
    <span
      className={cx(
        "text-label-sm inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  );
}
