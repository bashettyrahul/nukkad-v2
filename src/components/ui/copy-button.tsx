"use client";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { cx } from "@/lib/cx";

/** Copies `text`; shows "Copied" for a moment. Falls back to a prompt if the clipboard is blocked. */
export function CopyButton({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-live="polite"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          window.prompt("Copy this:", text);
        }
      }}
      className={cx("inline-flex items-center justify-center gap-1.5 transition active:scale-[0.98]", className)}
    >
      {copied ? <Check className="size-[18px]" /> : <Copy className="size-[18px]" />}
      {copied ? "Copied!" : label}
    </button>
  );
}
