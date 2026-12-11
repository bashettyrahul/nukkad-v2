"use client";
import { ArrowUpRight, Check, Copy, Link2 } from "lucide-react";
import { useState } from "react";
import { WhatsAppIcon } from "@/modules/orders/components/checkout-bar";

/** Shop link with Copy, WhatsApp share and (desktop) View live. */
export function ShopLinkBar({ url, storeName }: { url: string; storeName: string }) {
  const [copied, setCopied] = useState(false);
  const display = url.replace(/^https?:\/\//, "");
  const share = `Hi! You can now see all my items and order from ${storeName} here: ${url}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy your shop link:", url);
    }
  }

  return (
    <div className="border-line bg-surface shadow-card flex items-center gap-2 rounded-2xl border p-1.5 pl-3.5">
      <Link2 className="text-brand size-[18px] shrink-0" />
      <span className="text-label-md min-w-0 flex-1 truncate">{display}</span>
      <button
        type="button"
        onClick={copy}
        aria-live="polite"
        className="bg-cream hover:bg-line/60 text-brand text-label-md flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 transition active:scale-95"
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
        <span className="sr-only sm:hidden">{copied ? "Copied" : "Copy link"}</span>
      </button>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(share)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="bg-whatsapp text-ink hover:bg-whatsapp-strong text-label-md flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 transition active:scale-95"
      >
        <WhatsAppIcon className="size-4" /> Share
      </a>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="bg-brand hover:bg-brand-strong text-label-md hidden h-11 shrink-0 items-center gap-1 rounded-xl px-3 text-white transition lg:flex"
      >
        View live <ArrowUpRight className="size-4" />
      </a>
    </div>
  );
}
