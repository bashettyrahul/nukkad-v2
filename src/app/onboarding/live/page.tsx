import { ArrowRight, ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { cx } from "@/lib/cx";
import { publicEnv } from "@/lib/env";
import { formatINR } from "@/lib/money";
import { WhatsAppIcon } from "@/modules/orders/components/checkout-bar";
import { ProductVisual } from "@/modules/products/components/product-visual";
import { listMyProducts } from "@/modules/products/queries";
import { Confetti, InstagramBioButton, ShopLinkCard } from "@/modules/stores/components/shop-live";
import { getMyStore } from "@/modules/stores/queries";
import { storeCategory } from "@/modules/stores/schemas";
import { OnboardingHeader, StepSkeleton } from "../shell";

export const metadata: Metadata = { title: "Your shop is live" };

export default function OnboardingLivePage() {
  return (
    <>
      <OnboardingHeader step={3} />
      <Suspense fallback={<StepSkeleton />}>
        <Live />
      </Suspense>
    </>
  );
}

async function Live() {
  await connection(); // the session check reads the clock; keep it out of the prerender
  const store = await getMyStore();
  if (!store) redirect("/onboarding");
  const products = await listMyProducts(store.id);
  const first = products[0];
  const cat = storeCategory(store.category);
  const url = `${publicEnv.NEXT_PUBLIC_SITE_URL}/${store.handle}`;
  const shareText = `Hi! My shop ${store.name} is now online. See everything and order on WhatsApp here: ${url}`;

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-6 pb-32 lg:max-w-4xl lg:pt-12 lg:pb-16">
      <Confetti />
      <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
        <div className="flex flex-col items-center text-center">
          <span className="bg-peach text-brand text-label-md inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5">
            🎉 Congratulations!
          </span>
          <h1 className="text-headline-xl lg:text-headline-xl mt-3 text-[1.75rem] leading-9">Your shop is live!</h1>
          <p className="text-ink-soft mt-1.5 max-w-xs text-[15px]">
            <strong className="text-ink">{store.name}</strong> is ready to take orders on WhatsApp.
          </p>

          {/* Mini phone showing the real storefront */}
          <div className="relative mt-6 w-full max-w-[300px]">
            <div className="from-peach-strong/40 via-mint-strong/30 absolute -inset-2 rounded-[34px] bg-gradient-to-b to-transparent blur-md" />
            <div className="bg-surface shadow-float relative rounded-[28px] p-2.5">
              <div className="bg-line mx-auto mb-2 h-3 w-16 rounded-full" />
              <div className="bg-paper flex flex-col gap-2 rounded-[20px] p-2.5 text-left">
                <div className="bg-surface shadow-card flex items-center gap-2 rounded-xl p-2">
                  <span className="bg-peach flex size-10 shrink-0 items-center justify-center rounded-lg text-xl">
                    {cat.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold">{store.name}</span>
                    <span className="text-brand block truncate text-[10px] font-medium">
                      {url.replace(/^https?:\/\//, "")}
                    </span>
                  </span>
                  <span className="bg-brand-soft text-brand-strong rounded-full px-1.5 py-0.5 text-[9px] font-bold">
                    Open
                  </span>
                </div>
                {first ? (
                  <div className="bg-surface shadow-card flex items-center gap-2 rounded-xl p-2">
                    <ProductVisual
                      name={first.name}
                      imagePath={first.image_paths[0]}
                      width={120}
                      fallbackEmoji={cat.emoji}
                      className="size-12 shrink-0 rounded-lg"
                      emojiClassName="text-2xl"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-bold">{first.name}</span>
                      {first.description && (
                        <span className="text-ink-soft block truncate text-[9px]">{first.description}</span>
                      )}
                      <span className="text-brand block text-[11px] font-extrabold">
                        {formatINR(first.price_paise)}
                      </span>
                    </span>
                    <span className="bg-brand flex size-6 items-center justify-center rounded-full text-white">
                      <Plus className="size-3.5" />
                    </span>
                  </div>
                ) : (
                  <Link
                    href="/dashboard/items/new"
                    className="border-line text-ink-soft flex h-16 items-center justify-center gap-1 rounded-xl border border-dashed text-[11px] font-semibold"
                  >
                    <Plus className="size-3.5" /> Add your first item
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 lg:mt-0">
          <ShopLinkCard url={url} />

          <div className="mt-2 flex items-center justify-between px-1">
            <span className="text-label-lg">Spread the word</span>
            <span className="text-ink-soft text-xs">Recommended</span>
          </div>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-whatsapp text-ink shadow-raised hover:bg-whatsapp-strong flex min-h-[64px] items-center gap-3 rounded-2xl p-3 transition active:scale-[0.99]"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/30">
              <WhatsAppIcon className="size-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="text-label-lg block font-bold">Share on WhatsApp</span>
              <span className="block truncate text-xs opacity-80">Send to friends, groups, or your Status</span>
            </span>
            <ChevronRight className="size-5" />
          </a>
          <InstagramBioButton url={url} />

          <div className="border-line bg-surface/95 shadow-bar fixed inset-x-0 bottom-0 z-30 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:static lg:mt-4 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
            <Link href="/dashboard" className={cx(buttonClass("primary", "lg", true), "mx-auto max-w-xl")}>
              Go to dashboard <ArrowRight className="size-5" />
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
