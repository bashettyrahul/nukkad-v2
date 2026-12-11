"use client";
import { Check, Share2 } from "lucide-react";
import { useState } from "react";
import { cx } from "@/lib/cx";

/** Uses the phone's share sheet when there is one, otherwise copies the link. */
export function ShareButton({
  url,
  title,
  text,
  label = "Share",
  showLabel = true,
  className,
}: {
  url?: string;
  title?: string;
  text?: string;
  label?: string;
  showLabel?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const link = url ?? window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ url: link, title, text });
        return;
      } catch {
        return; // user closed the share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this link:", link);
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      aria-label={showLabel ? undefined : label}
      aria-live="polite"
      className={cx(
        "border-line bg-surface text-ink hover:bg-cream inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border font-semibold transition active:scale-95",
        showLabel ? "text-label-lg px-3.5" : "w-11",
        className,
      )}
    >
      {copied ? <Check className="text-brand size-[18px]" /> : <Share2 className="size-[18px]" />}
      {showLabel && <span>{copied ? "Copied" : label}</span>}
    </button>
  );
}
