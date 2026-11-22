import Link from "next/link";
import { signOut } from "@/modules/auth/actions";

const nav = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/products", label: "Products" },
  { href: "/dashboard/orders", label: "Orders" },
] as const;

/** Static chrome only; every page reads the session inside its own <Suspense>. */
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-line border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <Link href="/dashboard" className="font-bold">
            Nukkad
          </Link>
          <nav className="flex items-center gap-5 text-sm">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="text-ink-soft hover:text-ink">
                {n.label}
              </Link>
            ))}
            <form action={signOut}>
              <button className="text-ink-soft hover:text-ink">Sign out</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">{children}</main>
    </div>
  );
}
