"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { cx } from "@/lib/cx";

/** `badge` is any node (e.g. a streamed count); its wrapper hides itself when the badge renders nothing. */
export type NavItem = { href: string; label: string; icon: ReactNode; badge?: ReactNode };

type IsActive = (href: string) => boolean;
const none: IsActive = () => false;

/** Exact match for the section root ("/dashboard"), prefix match for the rest. */
function useIsActive(rootHref: string): IsActive {
  const path = usePathname();
  return (href) => (href === rootHref ? path === href : path === href || path.startsWith(`${href}/`));
}

/**
 * Reading the URL is request data, so on dynamic routes it must sit inside <Suspense>.
 * The links render immediately without a highlight, then the highlighted version streams in.
 */
function WithActive({ rootHref, render }: { rootHref: string; render: (isActive: IsActive) => ReactNode }) {
  return <Suspense fallback={render(none)}>{<Active rootHref={rootHref} render={render} />}</Suspense>;
}
function Active({ rootHref, render }: { rootHref: string; render: (isActive: IsActive) => ReactNode }) {
  return render(useIsActive(rootHref));
}

/** Phone navigation: big icon + word tabs above the home indicator. */
export function BottomTabBar({ items, rootHref }: { items: NavItem[]; rootHref: string }) {
  return (
    <nav
      aria-label="Main"
      className="border-line bg-surface/92 shadow-bar fixed inset-x-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden print:hidden"
    >
      <WithActive
        rootHref={rootHref}
        render={(isActive) => (
          <ul className="mx-auto grid max-w-xl" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
            {items.map((n) => {
              const active = isActive(n.href);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "flex h-16 flex-col items-center justify-center gap-1",
                      active ? "text-brand" : "text-ink-soft",
                    )}
                  >
                    <span
                      className={cx(
                        "relative flex h-7 w-14 items-center justify-center rounded-full transition-colors [&_svg]:size-[22px]",
                        active && "bg-brand-soft",
                      )}
                    >
                      {n.icon}
                      {n.badge && (
                        <span className="bg-danger absolute -top-1 right-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white empty:hidden">
                          {n.badge}
                        </span>
                      )}
                    </span>
                    <span className="text-label-sm">{n.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      />
    </nav>
  );
}

/** Desktop navigation: sticky left rail with brand, links, and a footer slot (shop switch, log out). */
export function Sidebar({
  items,
  rootHref,
  brand,
  footer,
}: {
  items: NavItem[];
  rootHref: string;
  brand: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <aside className="border-line bg-surface sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r px-4 py-5 lg:flex print:hidden">
      <div className="px-2">{brand}</div>
      <nav aria-label="Main" className="mt-8 flex-1">
        <WithActive
          rootHref={rootHref}
          render={(isActive) => (
            <ul className="flex flex-col gap-1">
              {items.map((n) => {
                const active = isActive(n.href);
                return (
                  <li key={n.href}>
                    <Link
                      href={n.href}
                      aria-current={active ? "page" : undefined}
                      className={cx(
                        "text-label-lg flex h-11 items-center gap-3 rounded-xl px-3 transition-colors [&_svg]:size-5",
                        active ? "bg-brand-soft text-brand-strong" : "text-ink-soft hover:bg-cream hover:text-ink",
                      )}
                    >
                      {n.icon}
                      <span className="flex-1">{n.label}</span>
                      {n.badge && (
                        <span className="bg-danger rounded-full px-2 py-0.5 text-[11px] font-bold text-white empty:hidden">
                          {n.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        />
      </nav>
      {footer}
    </aside>
  );
}
