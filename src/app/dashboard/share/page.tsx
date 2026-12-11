import { Download, Printer } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { cx } from "@/lib/cx";
import { publicEnv } from "@/lib/env";
import { formatINR } from "@/lib/money";
import { qrSvg } from "@/lib/qr";
import { WhatsAppIcon } from "@/modules/orders/components/checkout-bar";
import { ProductVisual } from "@/modules/products/components/product-visual";
import { ShopLinkCard } from "@/modules/stores/components/shop-live";
import { storeTheme } from "@/modules/stores/components/store-header";
import { getMyStore } from "@/modules/stores/queries";
import { storeCategory } from "@/modules/stores/schemas";
import { featuredItems } from "./featured";

export const metadata: Metadata = { title: "Share kit" };

export default function SharePage() {
  return (
    <Suspense fallback={<div className="bg-line/40 rounded-card h-96 animate-pulse" aria-busy="true" />}>
      <ShareKit />
    </Suspense>
  );
}

function Section({
  title,
  subtitle,
  badge,
  children,
}: {
  title: string;
  subtitle: string;
  badge?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-line bg-surface shadow-card rounded-card flex flex-col gap-4 border p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-headline-sm">{title}</h2>
          <p className="text-ink-soft text-sm">{subtitle}</p>
        </div>
        {badge && (
          <span className="bg-mint text-brand-strong text-label-sm shrink-0 rounded-full px-2.5 py-1">{badge}</span>
        )}
      </div>
      {children}
    </section>
  );
}

async function ShareKit() {
  await connection(); // reads the session
  const store = await getMyStore();
  if (!store) redirect("/onboarding");

  const url = `${publicEnv.NEXT_PUBLIC_SITE_URL}/${store.handle}`;
  const display = url.replace(/^https?:\/\//, "");
  const emoji = storeCategory(store.category).emoji;
  const [items, qr] = await Promise.all([featuredItems(store.id), qrSvg(url)]);

  const statusText = [
    `${store.name} is taking orders! 🛍️`,
    ...items.map((i) => `• ${i.name}: ${formatINR(i.pricePaise)}`),
    "",
    `See everything and order on WhatsApp: ${url}`,
  ].join("\n");
  const quickText = `Order from my shop here 👉 ${url}`;

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <div>
        <h1 className="text-headline-xl lg:text-headline-lg text-[1.5rem] leading-8">Share your shop</h1>
        <p className="text-ink-soft text-sm lg:text-base">
          Your link, a QR poster and ready-made posts for WhatsApp and Instagram.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start lg:gap-6">
        <div className="flex flex-col gap-4">
          <ShopLinkCard url={url} />

          <Section title="WhatsApp Status" subtitle="A ready-made message with your top items" badge="Status ready">
            <div className="bg-cream flex flex-col gap-2 rounded-2xl p-3">
              <div className="bg-brand flex items-center justify-between rounded-xl px-3 py-2.5 text-white">
                <span className="text-label-lg flex items-center gap-2">
                  <span aria-hidden>{emoji}</span> {store.name}
                </span>
                <span className="text-label-sm rounded-full bg-white/20 px-2 py-0.5">
                  {store.is_accepting_orders ? "Taking orders" : "Paused"}
                </span>
              </div>
              {items.length === 0 ? (
                <p className="text-ink-soft p-3 text-center text-sm">Add items to show them here.</p>
              ) : (
                items.map((i) => (
                  <div key={i.name} className="bg-surface flex items-center gap-3 rounded-xl p-2">
                    <ProductVisual
                      name={i.name}
                      imagePath={i.imagePath ?? undefined}
                      width={120}
                      fallbackEmoji={emoji}
                      className="size-12 shrink-0 rounded-lg"
                      emojiClassName="text-2xl"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="text-label-md block truncate">{i.name}</span>
                      {i.description && <span className="text-ink-soft block truncate text-xs">{i.description}</span>}
                    </span>
                    <span className="text-brand text-label-lg shrink-0 pr-1">{formatINR(i.pricePaise)}</span>
                  </div>
                ))
              )}
              <p className="bg-surface/70 text-ink-soft rounded-lg py-1.5 text-center text-xs">
                Order now: <span className="text-brand font-semibold">{display}</span>
              </p>
            </div>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(statusText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass("whatsapp", "lg", true)}
            >
              <WhatsAppIcon className="size-5" /> Share on WhatsApp
            </a>
          </Section>

          <Section title="Copy-ready message" subtitle="Quick text for WhatsApp groups and broadcasts">
            <p className="bg-cream rounded-xl p-3 text-sm">
              Order from my shop here 👉 <span className="text-brand font-semibold">{display}</span>
            </p>
            <CopyButton text={quickText} className={buttonClass("primary", "md", true)} />
          </Section>
        </div>

        <div className="flex flex-col gap-4">
          <Section title="Instagram story" subtitle="A story image with your top items and link">
            <div
              className={cx(
                "shadow-raised mx-auto flex aspect-[9/16] w-48 flex-col items-center justify-between rounded-2xl bg-gradient-to-br p-4 text-center",
                storeTheme(store.theme),
              )}
              aria-label="Story preview"
            >
              <span className="bg-surface text-label-sm rounded-full px-2.5 py-1">Fresh from {store.city}</span>
              <div className="flex w-full flex-col items-center gap-1.5">
                <span className="bg-surface flex size-12 items-center justify-center rounded-xl text-2xl">{emoji}</span>
                <span className="text-label-lg leading-tight">{store.name}</span>
                {items.slice(0, 3).map((i) => (
                  <span
                    key={i.name}
                    className="bg-surface/85 flex w-full justify-between rounded-md px-1.5 py-0.5 text-[9px]"
                  >
                    <span className="truncate">{i.name}</span>
                    <span className="text-brand font-bold">{formatINR(i.pricePaise)}</span>
                  </span>
                ))}
              </div>
              <span className="bg-surface text-brand truncate rounded-full px-2 py-1 text-[9px] font-semibold">
                {display}
              </span>
            </div>
            <a href="/dashboard/share/story" download className={buttonClass("primary", "md", true)}>
              <Download className="size-5" /> Download image
            </a>
          </Section>

          <Section title="Printable QR poster" subtitle="Stick it on your counter, packaging or society notice board">
            <div className="bg-cream flex flex-col items-center gap-2 rounded-2xl p-5 text-center">
              <div
                className="bg-surface shadow-card size-36 rounded-xl p-2 [&_svg]:size-full"
                dangerouslySetInnerHTML={{ __html: qr }}
                role="img"
                aria-label={`QR code for ${display}`}
              />
              <p className="text-headline-sm">Scan to order from {store.name}</p>
              <span className="bg-mint text-brand-strong text-label-md rounded-full px-3 py-1">{display}</span>
            </div>
            <Link href="/dashboard/share/poster" className={buttonClass("primary", "md", true)}>
              <Printer className="size-5" /> Print or save as PDF
            </Link>
          </Section>
        </div>
      </div>
    </div>
  );
}
