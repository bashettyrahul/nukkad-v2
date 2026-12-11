import { ExternalLink, SlidersHorizontal } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { publicEnv } from "@/lib/env";
import { catalogImageUrl } from "@/lib/storage";
import { ShopSettingsForm } from "@/modules/stores/components/shop-settings-form";
import { getMyStore } from "@/modules/stores/queries";

export const metadata: Metadata = { title: "My shop" };

export default function ShopSettingsPage() {
  return (
    <Suspense fallback={<div className="bg-line/40 rounded-card h-96 animate-pulse" aria-busy="true" />}>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  await connection(); // reads the session
  const store = await getMyStore();
  if (!store) redirect("/onboarding");
  const url = `${publicEnv.NEXT_PUBLIC_SITE_URL}/${store.handle}`;

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="bg-mint text-brand-strong flex size-10 shrink-0 items-center justify-center rounded-full">
            <SlidersHorizontal className="size-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-headline-md lg:text-headline-lg truncate">My shop settings</h1>
            <p className="text-ink-soft truncate text-sm">How customers see your shop</p>
          </div>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-cream hover:bg-line/60 text-label-md flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5"
        >
          <ExternalLink className="text-brand size-4" /> Preview
        </a>
      </div>
      <ShopSettingsForm
        url={url}
        store={{
          id: store.id,
          handle: store.handle,
          name: store.name,
          tagline: store.tagline,
          story: store.story,
          category: store.category,
          city: store.city,
          whatsappLocal: store.whatsapp_e164.replace(/^\+91/, ""),
          theme: store.theme,
          logoPath: store.logo_path,
          logoUrl: store.logo_path ? catalogImageUrl(store.logo_path, 240) : null,
          isAcceptingOrders: store.is_accepting_orders,
        }}
      />
    </div>
  );
}
