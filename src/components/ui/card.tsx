import type { HTMLAttributes } from "react";
import { cx } from "@/lib/cx";

const pads = { none: "", sm: "p-3", md: "p-4", lg: "p-5" } as const;

/** White card on the cream canvas: hairline sand border + a whisper of warm shadow. */
export function Card({
  padding = "md",
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { padding?: keyof typeof pads }) {
  return (
    <div
      className={cx("border-line bg-surface shadow-card rounded-card border", pads[padding], className)}
      {...props}
    />
  );
}

/** Card heading row: title on the left, optional action (link/button) on the right. */
export function CardHeader({
  title,
  action,
  className,
}: {
  title: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex items-center justify-between gap-3", className)}>
      <h2 className="text-headline-sm text-ink">{title}</h2>
      {action}
    </div>
  );
}
