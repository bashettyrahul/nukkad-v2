"use client";
import { useTransition } from "react";
import { setProductVisibility } from "../actions";

export function VisibilityToggle({ productId, visible }: { productId: string; visible: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => start(() => setProductVisibility(productId, !visible))}
      className={`rounded-full px-3 py-1 text-xs font-semibold ${visible ? "bg-brand/10 text-brand" : "bg-line text-ink-soft"}`}
    >
      {pending ? "…" : visible ? "Visible" : "Hidden"}
    </button>
  );
}
