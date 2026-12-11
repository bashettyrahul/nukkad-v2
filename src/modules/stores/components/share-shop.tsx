"use client";
import { useState } from "react";

/** The two things a new seller most needs to do with their link: send it on WhatsApp, or copy it. */
export function ShareShop({ url, storeName }: { url: string; storeName: string }) {
  const [copied, setCopied] = useState(false);
  const text = `Hi! You can now see all my items and order from ${storeName} here: ${url}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy your shop link:", url);
    }
  }

  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <a
        href={`https://wa.me/?text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="bg-whatsapp text-ink hover:bg-whatsapp-strong flex h-14 items-center justify-center gap-2 rounded-2xl text-lg font-bold"
      >
        💬 Share on WhatsApp
      </a>
      <button
        onClick={copy}
        className="flex h-14 items-center justify-center gap-2 rounded-2xl border-2 border-white/30 text-lg font-bold text-white hover:bg-white/10"
        aria-live="polite"
      >
        {copied ? "✅ Link copied!" : "🔗 Copy link"}
      </button>
    </div>
  );
}
