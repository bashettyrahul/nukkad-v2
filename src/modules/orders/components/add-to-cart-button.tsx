"use client";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { useCart } from "./cart";

/** "+ Add" button that turns into − 1 + once the item is in the cart. */
export function AddToCartButton({
  productId,
  name,
  pricePaise,
  disabled,
  block = false,
}: {
  productId: string;
  name: string;
  pricePaise: number;
  disabled?: boolean;
  /** Stretch to the full width of the parent (product cards). */
  block?: boolean;
}) {
  const cart = useCart();
  const inCart = cart.lines.find((l) => l.productId === productId)?.quantity ?? 0;
  const width = block ? "w-full" : "w-44";

  if (disabled) {
    return (
      <span
        className={`bg-cream text-ink-soft text-label-lg flex h-11 items-center justify-center rounded-xl ${width}`}
      >
        Unavailable
      </span>
    );
  }

  if (inCart > 0) {
    return (
      <QuantityStepper value={inCart} label={name} onChange={(q) => cart.setQuantity(productId, q)} className={width} />
    );
  }

  return (
    <Button
      size="sm"
      onClick={() => cart.add({ productId, name, pricePaise })}
      aria-label={`Add ${name} to order`}
      className={`h-11 ${width}`}
    >
      <Plus className="size-4" strokeWidth={2.5} /> Add
    </Button>
  );
}
