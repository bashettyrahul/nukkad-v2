import { ArrowLeft, MessageCircle, ShoppingBag, Store } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { safeNextPath } from "@/lib/safe-next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Seller login" };

const perks = [
  { icon: Store, title: "Your own shop link", text: "Add your items once. Share one link anywhere." },
  { icon: MessageCircle, title: "Orders on WhatsApp", text: "Buyers send a ready-made order message to you." },
  { icon: ShoppingBag, title: "Simple to run", text: "Mark orders confirmed, paid and delivered from your phone." },
];

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-2">
      {/* Desktop only: brand panel on the left. */}
      <aside className="from-peach via-butter to-mint relative hidden overflow-hidden bg-gradient-to-br p-12 lg:flex lg:flex-col">
        <div className="bg-mint-strong/50 pointer-events-none absolute -right-20 -bottom-20 size-96 rounded-full blur-3xl" />
        <Link href="/" className="relative flex items-center gap-2.5">
          <span className="bg-brand text-headline-md flex size-10 items-center justify-center rounded-xl text-white">
            N
          </span>
          <span className="text-headline-md">Nukkad</span>
        </Link>
        <div className="relative my-auto max-w-md">
          <h2 className="text-headline-xl">Your shop on WhatsApp, ready in five minutes.</h2>
          <ul className="mt-8 flex flex-col gap-5">
            {perks.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="bg-surface shadow-card flex size-11 shrink-0 items-center justify-center rounded-xl">
                  <Icon className="text-brand size-5" />
                </span>
                <span>
                  <span className="text-label-lg block">{title}</span>
                  <span className="text-ink-soft text-sm">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-ink-soft relative text-sm">Made for Indian home businesses 🇮🇳</p>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="bg-paper/80 sticky top-0 z-10 pt-[env(safe-area-inset-top)] backdrop-blur-xl lg:static lg:bg-transparent">
          <div className="flex h-16 items-center gap-1 px-2 lg:px-8">
            <Link
              href="/"
              aria-label="Back to home"
              className="hover:bg-cream flex size-11 items-center justify-center rounded-full"
            >
              <ArrowLeft className="size-[22px]" />
            </Link>
            <span className="text-headline-sm text-brand font-bold lg:hidden">Nukkad</span>
            <span className="bg-cream text-ink-soft text-label-sm ml-1.5 rounded-full px-2 py-0.5 lg:hidden">
              Seller
            </span>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-4 pb-10 lg:justify-center lg:pt-0">
          <Suspense>
            {searchParams.then((sp) => (
              <LoginForm
                next={safeNextPath(typeof sp.next === "string" ? sp.next : null)}
                linkFailed={sp.error === "link"}
              />
            ))}
          </Suspense>
        </main>
      </div>
    </div>
  );
}
