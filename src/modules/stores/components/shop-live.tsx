"use client";
import { AtSign, Check, ChevronRight, Copy, Store } from "lucide-react";
import { useState } from "react";
import { cx } from "@/lib/cx";

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    window.prompt("Copy your shop link:", text);
    return false;
  }
}

/** Big copyable shop link. */
export function ShopLinkCard({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const display = url.replace(/^https?:\/\//, "");
  return (
    <div className="border-line bg-surface shadow-card rounded-card flex flex-col gap-2.5 border p-4">
      <div className="flex items-center justify-between">
        <span className="text-label-md text-ink-soft">Your shop link</span>
        <span className="bg-brand-soft text-brand-strong text-label-sm inline-flex items-center gap-1 rounded-full px-2 py-0.5">
          <span className="bg-brand size-1.5 animate-pulse rounded-full" /> Live
        </span>
      </div>
      <div className="bg-cream flex items-center justify-between gap-2 rounded-xl py-1.5 pr-1.5 pl-3.5">
        <span className="text-brand flex min-w-0 items-center gap-2 font-semibold">
          <Store className="size-[18px] shrink-0" />
          <span className="truncate select-all">{display}</span>
        </span>
        <button
          type="button"
          aria-live="polite"
          onClick={async () => {
            if (await copyText(url)) {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }
          }}
          className="bg-surface shadow-card text-label-md flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 active:scale-95"
        >
          {copied ? <Check className="text-brand size-4" /> : <Copy className="text-brand size-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

/** "Add to Instagram bio": copies the link and tells the seller where to paste it. */
export function InstagramBioButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => setCopied(await copyText(url))}
      className="border-line bg-surface shadow-card hover:bg-cream flex min-h-[58px] w-full items-center gap-3 rounded-2xl border p-3 text-left transition active:scale-[0.99]"
    >
      <span className="bg-rose flex size-10 shrink-0 items-center justify-center rounded-xl">
        <AtSign className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-label-lg block">Add to Instagram bio</span>
        <span className={cx("block text-xs", copied ? "text-brand font-semibold" : "text-ink-soft")}>
          {copied ? "Link copied! Paste it in Edit profile → Website" : "Copies your link for your profile"}
        </span>
      </span>
      {copied ? <Check className="text-brand size-5" /> : <ChevronRight className="text-ink-soft size-5" />}
    </button>
  );
}

const CONFETTI_COLORS = ["#2e6b48", "#95d5aa", "#f3c5a5", "#ffe39b", "#f8c5ce", "#25d366"];

/** Light CSS confetti burst; hidden for people who prefer reduced motion. */
export function Confetti() {
  // Deterministic layout so server and client render the same markup.
  const pieces = Array.from({ length: 36 }, (_, i) => ({
    left: (i * 37) % 100,
    delay: ((i * 53) % 20) / 10,
    duration: 2.4 + ((i * 29) % 15) / 10,
    size: 6 + ((i * 17) % 6),
    round: i % 3 !== 0,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  }));
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden motion-reduce:hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="animate-confetti absolute -top-4 opacity-0"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.round ? p.size : p.size * 0.6,
            borderRadius: p.round ? 9999 : 2,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
