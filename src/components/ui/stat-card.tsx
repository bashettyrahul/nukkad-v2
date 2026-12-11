import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

const mats = {
  peach: "bg-peach text-ink",
  mint: "bg-mint text-brand-strong",
  butter: "bg-butter text-ink",
  rose: "bg-rose text-ink",
} as const;

/** Dashboard number tile: icon on a pastel mat, label, big value, optional delta line. */
export function StatCard({
  label,
  value,
  icon,
  tone = "mint",
  note,
  className,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  tone?: keyof typeof mats;
  note?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("border-line bg-surface shadow-card rounded-card flex flex-col gap-3 border p-4", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-label-md text-ink-soft">{label}</span>
        <span className={cx("flex size-9 items-center justify-center rounded-xl [&_svg]:size-[18px]", mats[tone])}>
          {icon}
        </span>
      </div>
      <div>
        <p className="text-headline-lg text-ink tabular-nums">{value}</p>
        {note && <p className="text-ink-soft mt-0.5 text-xs">{note}</p>}
      </div>
    </div>
  );
}
