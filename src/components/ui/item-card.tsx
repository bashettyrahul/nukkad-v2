import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { formatINR } from "@/lib/money";
import { Tag } from "./chip";

export function discountPercent(pricePaise: number, compareAtPaise: number | null | undefined) {
  return compareAtPaise && compareAtPaise > pricePaise
    ? Math.round(((compareAtPaise - pricePaise) / compareAtPaise) * 100)
    : 0;
}

/**
 * Storefront product tile: square art on a pastel mat, name, one-line description,
 * price (with struck-through MRP) and an action slot (Add button / stepper).
 */
export function ItemCard({
  name,
  description,
  eyebrow,
  pricePaise,
  compareAtPaise,
  media,
  badge,
  soldOut = false,
  href,
  action,
}: {
  name: string;
  description?: string | null;
  /** Short green line above the name, e.g. section or pack size. */
  eyebrow?: string | null;
  pricePaise: number;
  compareAtPaise?: number | null;
  /** The image or emoji tile. Should fill its parent. */
  media: ReactNode;
  badge?: ReactNode;
  soldOut?: boolean;
  href?: string;
  action: ReactNode;
}) {
  const off = discountPercent(pricePaise, compareAtPaise);
  const Art = (
    <div className="relative aspect-square w-full overflow-hidden rounded-xl">
      <div
        className={cx(
          "size-full transition-transform duration-300 group-hover:scale-[1.03]",
          soldOut && "grayscale-[40%]",
        )}
      >
        {media}
      </div>
      {soldOut ? (
        <span className="bg-ink/35 absolute inset-0 flex items-center justify-center">
          <Tag tone="dark">Sold out</Tag>
        </span>
      ) : (
        <span className="absolute top-2 left-2 flex gap-1">
          {off > 0 && <Tag tone="danger">{off}% OFF</Tag>}
          {badge}
        </span>
      )}
    </div>
  );

  return (
    <li
      className={cx(
        "group border-line bg-surface shadow-card hover:shadow-raised flex flex-col rounded-2xl border p-2.5 transition-shadow sm:p-3",
        soldOut && "opacity-80",
      )}
    >
      {href ? (
        <Link href={href} className="block rounded-xl" aria-label={name}>
          {Art}
        </Link>
      ) : (
        Art
      )}
      <div className="flex flex-1 flex-col px-0.5 pt-2.5">
        {eyebrow && <span className="text-label-sm text-brand mb-0.5 line-clamp-1">{eyebrow}</span>}
        <h3 className={cx("text-label-lg sm:text-headline-sm line-clamp-2", soldOut ? "text-ink-soft" : "text-ink")}>
          {href ? <Link href={href}>{name}</Link> : name}
        </h3>
        {description && <p className="text-ink-soft mt-0.5 line-clamp-2 text-xs sm:text-sm">{description}</p>}
        <div className="mt-auto pt-2.5">
          <div className="mb-2 flex items-baseline gap-1.5">
            <span
              className={cx("text-headline-sm sm:text-price font-extrabold", soldOut ? "text-ink-soft" : "text-ink")}
            >
              {formatINR(pricePaise)}
            </span>
            {off > 0 && <span className="text-ink-soft text-xs line-through">{formatINR(compareAtPaise!)}</span>}
          </div>
          {action}
        </div>
      </div>
    </li>
  );
}
