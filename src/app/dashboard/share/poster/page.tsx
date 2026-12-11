import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { cx } from "@/lib/cx";
import { publicEnv } from "@/lib/env";
import { qrSvg } from "@/lib/qr";
import { catalogImageUrl } from "@/lib/storage";
import { storeTheme } from "@/modules/stores/components/store-header";
import { getMyStore } from "@/modules/stores/queries";
import { storeCategory } from "@/modules/stores/schemas";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "QR poster" };

export default function PosterPage() {
  return (
    <Suspense
      fallback={<div className="bg-line/40 mx-auto aspect-[148/210] w-full max-w-sm animate-pulse rounded-2xl" />}
    >
      <Poster />
    </Suspense>
  );
}

/** A5 counter poster. On screen it's a preview; printing hides everything else (see print: classes). */
async function Poster() {
  await connection(); // reads the session
  const store = await getMyStore();
  if (!store) redirect("/onboarding");
  const url = `${publicEnv.NEXT_PUBLIC_SITE_URL}/${store.handle}`;
  const display = url.replace(/^https?:\/\//, "");
  const qr = await qrSvg(url);

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-4 print:block print:max-w-none">
      <style>{`@page { size: A5 portrait; margin: 0; } @media print { html, body { background: white; min-height: 0 !important; height: auto; } }`}</style>
      <div className="flex items-center gap-1 print:hidden">
        <Link
          href="/dashboard/share"
          aria-label="Back to share kit"
          className="hover:bg-cream -ml-2 flex size-11 items-center justify-center rounded-full"
        >
          <ArrowLeft className="size-[22px]" />
        </Link>
        <h1 className="text-headline-md">QR poster (A5)</h1>
      </div>

      <article
        className={cx(
          "shadow-raised flex aspect-[148/210] w-full flex-col items-center justify-between overflow-hidden rounded-2xl bg-gradient-to-br p-7 text-center print:h-[209mm] print:w-[148mm] print:break-inside-avoid print:rounded-none print:shadow-none",
          storeTheme(store.theme),
        )}
      >
        <div className="flex flex-col items-center gap-2">
          <span className="bg-surface flex size-16 items-center justify-center overflow-hidden rounded-2xl text-3xl">
            {store.logo_path ? (
              // eslint-disable-next-line @next/next/no-img-element -- Supabase renders resized images
              <img src={catalogImageUrl(store.logo_path, 200)} alt="" className="size-full object-cover" />
            ) : (
              storeCategory(store.category).emoji
            )}
          </span>
          <p className="text-headline-lg leading-tight">{store.name}</p>
          {store.tagline && <p className="text-ink-soft text-sm">{store.tagline}</p>}
        </div>
        <div className="flex flex-col items-center gap-3">
          <div
            className="bg-surface size-44 rounded-2xl p-3 [&_svg]:size-full"
            dangerouslySetInnerHTML={{ __html: qr }}
            role="img"
            aria-label={`QR code for ${display}`}
          />
          <p className="text-headline-md">Scan to order</p>
          <p className="text-ink-soft text-sm">See everything and order on WhatsApp. No app needed.</p>
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="bg-surface text-brand text-label-lg rounded-full px-4 py-1.5">{display}</span>
          <span className="text-ink-soft text-[10px]">Made with Nukkad</span>
        </div>
      </article>

      <div className="print:hidden">
        <PrintButton />
        <p className="text-ink-soft mt-2 text-center text-xs">
          In the print window, choose “Save as PDF” to keep a copy, or print on A5 paper.
        </p>
      </div>
    </div>
  );
}
