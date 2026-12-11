"use client";
import { Lightbulb, X } from "lucide-react";
import { useState, useSyncExternalStore, type ReactNode } from "react";

const noop = () => () => {};

/** Butter-yellow tip card. Dismissal is remembered on this device. */
export function DismissibleTip({ storageKey, children }: { storageKey: string; children: ReactNode }) {
  const key = `nukkad:tip:${storageKey}`;
  // Hidden on the server and until we know it wasn't dismissed, so it never flashes.
  const dismissedEarlier = useSyncExternalStore(
    noop,
    () => {
      try {
        return localStorage.getItem(key) === "1";
      } catch {
        return false;
      }
    },
    () => true,
  );
  const [dismissedNow, setDismissedNow] = useState(false);
  if (dismissedEarlier || dismissedNow) return null;

  return (
    <aside className="bg-butter flex items-start gap-3 rounded-2xl p-4">
      <Lightbulb className="text-accent mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1 text-sm leading-relaxed">{children}</div>
      <button
        type="button"
        aria-label="Dismiss tip"
        onClick={() => {
          setDismissedNow(true);
          try {
            localStorage.setItem(key, "1");
          } catch {}
        }}
        className="hover:bg-butter-strong -mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full"
      >
        <X className="size-5" />
      </button>
    </aside>
  );
}
