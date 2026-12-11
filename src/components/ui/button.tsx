import type { ButtonHTMLAttributes } from "react";
import { cx } from "@/lib/cx";

type Variant = "primary" | "secondary" | "quiet" | "ghost" | "whatsapp" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-white shadow-card hover:bg-brand-strong",
  secondary: "border-[1.5px] border-brand bg-surface text-brand hover:bg-brand-soft",
  quiet: "border border-line bg-surface text-ink hover:bg-cream",
  ghost: "text-ink-soft hover:bg-cream hover:text-ink",
  // Dark text on WhatsApp green: white on #25D366 fails contrast (≈2:1).
  whatsapp: "bg-whatsapp text-ink shadow-card hover:bg-whatsapp-strong",
  danger: "border border-danger/30 bg-surface text-danger hover:bg-danger-soft",
};

const sizes: Record<Size, string> = {
  sm: "h-10 px-3.5 text-label-lg rounded-xl",
  md: "h-12 px-5 text-label-lg rounded-2xl", // 48px: minimum tap target
  lg: "h-[52px] px-6 text-base font-bold rounded-2xl",
};

/** Shared button look, so links (<Link className={buttonClass()}>) match real buttons. */
export function buttonClass(variant: Variant = "primary", size: Size = "md", block = false) {
  return cx(
    "inline-flex shrink-0 items-center justify-center gap-2 font-semibold whitespace-nowrap transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    sizes[size],
    block && "w-full",
  );
}

export function Button({
  variant = "primary",
  size = "md",
  block = false,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; block?: boolean }) {
  return <button className={cx(buttonClass(variant, size, block), className)} {...props} />;
}
