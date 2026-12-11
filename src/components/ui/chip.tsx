import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";

/** Pill filter. 36px visual height inside a 44px+ hit area (vertical padding on the button). */
export function Chip({
  active = false,
  count,
  icon,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; count?: number; icon?: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cx("group shrink-0 py-1 outline-none", className)}
      {...props}
    >
      <span
        className={cx(
          "text-label-md group-focus-visible:ring-brand/40 flex h-9 items-center gap-1.5 rounded-full px-3.5 whitespace-nowrap transition-colors group-focus-visible:ring-3",
          active ? "bg-brand text-white" : "border-line bg-surface text-ink-soft hover:text-ink border",
        )}
      >
        {icon}
        {children}
        {count !== undefined && <span className={active ? "text-white/75" : "text-ink-soft/70"}>{count}</span>}
      </span>
    </button>
  );
}

const tagTones = {
  neutral: "bg-surface/90 text-ink",
  brand: "bg-brand-soft text-brand-strong",
  butter: "bg-butter text-ink",
  rose: "bg-rose text-ink",
  danger: "bg-danger text-white",
  dark: "bg-ink text-white",
} as const;

/** Small non-interactive tag: "17% OFF", "Bestseller", "Sold out". */
export function Tag({
  tone = "neutral",
  icon,
  className,
  children,
}: {
  tone?: keyof typeof tagTones;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        "text-label-sm inline-flex items-center gap-1 rounded-full px-2.5 py-1 whitespace-nowrap",
        tagTones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
