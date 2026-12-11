import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { formatINR } from "@/lib/money";

/** One order in a list: who, what, how much, status, when. The whole card links to the order. */
export function OrderCard({
  href,
  code,
  customerName,
  summary,
  totalPaise,
  when,
  status,
  footer,
}: {
  href: string;
  code: string;
  customerName: string;
  /** e.g. "2× Belgian cake, 1× Tiramisu" */
  summary: string;
  totalPaise: number;
  when: string;
  status: ReactNode;
  /** Optional row of quick actions under the card body. */
  footer?: ReactNode;
}) {
  return (
    <li className="border-line bg-surface shadow-card rounded-card hover:shadow-raised border transition-shadow">
      <Link href={href} className="flex items-start gap-3 p-4">
        <span className="bg-peach text-ink flex size-11 shrink-0 items-center justify-center rounded-xl text-base font-bold">
          {customerName.trim().charAt(0).toUpperCase() || "?"}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="text-label-lg text-ink truncate">{customerName}</span>
            <span className="text-ink shrink-0 font-extrabold tabular-nums">{formatINR(totalPaise)}</span>
          </span>
          <span className="text-ink-soft mt-0.5 line-clamp-1 block text-sm">{summary}</span>
          <span className="mt-2 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              {status}
              <span className="text-ink-soft text-xs">
                #{code} · {when}
              </span>
            </span>
            <ChevronRight className="text-ink-soft size-4 shrink-0" />
          </span>
        </span>
      </Link>
      {footer && <div className="border-line flex gap-2 border-t px-4 py-3">{footer}</div>}
    </li>
  );
}
