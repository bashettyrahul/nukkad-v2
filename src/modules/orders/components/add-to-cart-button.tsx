"use client";
import { useCart } from "./cart";

export function AddToCartButton({
  productId,
  name,
  pricePaise,
  disabled,
}: {
  productId: string;
  name: string;
  pricePaise: number;
  disabled?: boolean;
}) {
  const cart = useCart();
  const inCart = cart.lines.find((l) => l.productId === productId)?.quantity ?? 0;

  if (disabled) {
    return <span className="text-ink-soft text-sm">Sold out</span>;
  }

  if (inCart > 0) {
    return (
      <div className="flex items-center gap-2">
        <button
          aria-label={`Remove one ${name}`}
          onClick={() => cart.setQuantity(productId, inCart - 1)}
          className="border-line h-9 w-9 rounded-lg border bg-white"
        >
          −
        </button>
        <span className="w-6 text-center font-semibold">{inCart}</span>
        <button
          aria-label={`Add one ${name}`}
          onClick={() => cart.setQuantity(productId, inCart + 1)}
          className="border-line h-9 w-9 rounded-lg border bg-white"
        >
          +
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => cart.add({ productId, name, pricePaise })}
      className="bg-brand hover:bg-brand-strong h-9 rounded-lg px-4 text-sm font-semibold text-white"
    >
      Add
    </button>
  );
}
