import { House, LogOut, Package, ReceiptText, Share2, Store } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { BottomTabBar, Sidebar, type NavItem } from "@/components/ui/nav";
import { signOut } from "@/modules/auth/actions";
import { getStoreStats } from "@/modules/orders/queries";
import { AcceptingOrdersSwitch } from "@/modules/stores/components/accepting-orders-switch";
import { getMyStore } from "@/modules/stores/queries";
import { storeCategory } from "@/modules/stores/schemas";

/** One store + pending-count lookup per request, shared by every slot below. */
const loadShell = cache(async () => {
  await connection(); // session check reads the clock; keep it out of the prerender
  const store = await getMyStore();
  const pending = store ? (await getStoreStats(store.id)).pending : 0;
  return { store, pending };
});

async function PendingCount() {
  const { pending } = await loadShell();
  return pending > 0 ? <>{pending > 99 ? "99+" : pending}</> : null;
}

async function StoreName({ withIcon = false }: { withIcon?: boolean }) {
  const { store } = await loadShell();
  if (!store) return <span className="text-headline-sm text-brand">Nukkad</span>;
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      {withIcon && (
        <span className="bg-peach flex size-10 shrink-0 items-center justify-center rounded-xl text-xl" aria-hidden>
          {storeCategory(store.category).emoji}
        </span>
      )}
      <span className="min-w-0">
        <span className="text-headline-sm block truncate">{store.name}</span>
        {withIcon && <span className="text-ink-soft block truncate text-xs">nukkad/{store.handle}</span>}
      </span>
    </span>
  );
}

async function SidebarFooter() {
  const { store } = await loadShell();
  return (
    <div className="flex flex-col gap-2">
      {store && (
        <AcceptingOrdersSwitch
          storeId={store.id}
          handle={store.handle}
          accepting={store.is_accepting_orders}
          variant="card"
        />
      )}
      <form action={signOut}>
        <button className="text-ink-soft hover:bg-cream hover:text-ink text-label-md flex h-11 w-full items-center gap-3 rounded-xl px-3">
          <LogOut className="size-5" /> Log out
        </button>
      </form>
    </div>
  );
}

const nav: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: <House /> },
  {
    href: "/dashboard/orders",
    label: "Orders",
    icon: <ReceiptText />,
    badge: (
      <Suspense fallback={null}>
        <PendingCount />
      </Suspense>
    ),
  },
  { href: "/dashboard/items", label: "Items", icon: <Package /> },
  { href: "/dashboard/shop", label: "My shop", icon: <Store /> },
  { href: "/dashboard/share", label: "Share", icon: <Share2 /> },
];

/** Static chrome; everything that needs the session streams in through <Suspense>. */
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex flex-1">
      <Sidebar
        items={nav}
        rootHref="/dashboard"
        brand={
          <Link href="/dashboard" className="block">
            <Suspense fallback={<span className="bg-line/60 block h-10 w-40 animate-pulse rounded-xl" />}>
              <StoreName withIcon />
            </Suspense>
          </Link>
        }
        footer={
          <Suspense fallback={null}>
            <SidebarFooter />
          </Suspense>
        }
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Phone top bar */}
        <header className="bg-paper/85 sticky top-0 z-30 pt-[env(safe-area-inset-top)] shadow-[0_1px_8px_rgba(46,107,72,0.06)] backdrop-blur-xl lg:hidden print:hidden">
          <div className="flex h-16 items-center justify-between gap-2 px-4">
            <Link href="/dashboard" className="flex min-w-0 items-center gap-2">
              <Store className="text-brand size-6 shrink-0" />
              <Suspense fallback={<span className="bg-line/60 block h-5 w-32 animate-pulse rounded" />}>
                <StoreName />
              </Suspense>
            </Link>
            <form action={signOut}>
              <button
                aria-label="Log out"
                className="text-ink-soft hover:bg-cream flex size-11 items-center justify-center rounded-full"
              >
                <LogOut className="size-5" />
              </button>
            </form>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-28 lg:px-8 lg:pt-8 lg:pb-12 print:max-w-none print:p-0">
          {children}
        </main>
      </div>

      <BottomTabBar items={nav} rootHref="/dashboard" />
    </div>
  );
}
