"use client";
import { ShoppingBag, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { CartBar } from "@/components/ui/cart-bar";
import { Field } from "@/components/ui/field";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { cx } from "@/lib/cx";
import { formatINR } from "@/lib/money";
import { placeOrder } from "../actions";
import { useCart } from "./cart";

const BUYER_KEY = "nukkad:buyer";

export function WhatsAppIcon({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1.1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}

/**
 * Phones: floating cart bar that opens the order sheet.
 * Pass `hideOnDesktop` on pages that also render <CheckoutPanel> in a side column.
 */
export function CheckoutBar({
  storeHandle,
  acceptingOrders,
  hideOnDesktop = false,
}: {
  storeHandle: string;
  acceptingOrders: boolean;
  hideOnDesktop?: boolean;
}) {
  const cart = useCart();
  const [wantOpen, setOpen] = useState(false);
  const open = wantOpen && cart.count > 0; // emptying the cart from inside the sheet closes it
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      {cart.count > 0 && (
        <CartBar
          count={cart.count}
          totalPaise={cart.totalPaise}
          disabled={!acceptingOrders}
          onClick={() => setOpen(true)}
          hint={acceptingOrders ? "Tap to see your order" : "Shop is not taking orders"}
          className={hideOnDesktop ? "lg:hidden" : ""}
          cta={
            acceptingOrders ? (
              <>
                <WhatsAppIcon className="size-5" /> Order now
              </>
            ) : (
              "Closed"
            )
          }
        />
      )}

      <dialog
        ref={dialog}
        aria-labelledby="order-sheet-title"
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        className="bg-surface shadow-sheet backdrop:bg-ink/50 animate-sheet-up mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-0 backdrop:backdrop-blur-[2px] sm:mb-auto sm:rounded-3xl"
      >
        {open && (
          <div className="px-4 pt-2 pb-[env(safe-area-inset-bottom)] sm:px-6 sm:pt-5">
            <div className="bg-line mx-auto mb-3 h-1.5 w-10 rounded-full sm:hidden" aria-hidden />
            <div className="flex items-center justify-between">
              <h2 id="order-sheet-title" className="text-headline-md">
                Your order
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="bg-cream hover:bg-line flex size-11 items-center justify-center rounded-full"
                aria-label="Close"
              >
                <X className="size-5" />
              </button>
            </div>
            <OrderForm storeHandle={storeHandle} acceptingOrders={acceptingOrders} />
          </div>
        )}
      </dialog>
    </>
  );
}

/** Desktop: sticky order panel beside the catalogue. Same form as the phone sheet. */
export function CheckoutPanel({ storeHandle, acceptingOrders }: { storeHandle: string; acceptingOrders: boolean }) {
  const cart = useCart();
  return (
    <div className="border-line bg-surface shadow-card rounded-card no-scrollbar max-h-[calc(100dvh-7rem)] overflow-y-auto border px-5">
      <div className="border-line bg-surface sticky top-0 z-10 flex items-center justify-between border-b pt-5 pb-3">
        <h2 className="text-headline-sm flex items-center gap-2">
          <ShoppingBag className="text-brand size-5" />
          Your order
          {cart.count > 0 && <span className="text-ink-soft text-sm font-semibold">({cart.count})</span>}
        </h2>
        {cart.count > 0 && (
          <button onClick={cart.clear} className="text-ink-soft hover:text-danger text-label-md h-9 px-1">
            Clear all
          </button>
        )}
      </div>
      {cart.count === 0 ? (
        <div className="flex flex-col items-center px-4 py-10 text-center">
          <span className="bg-peach flex size-14 items-center justify-center rounded-2xl">
            <ShoppingBag className="text-ink size-6" />
          </span>
          <p className="text-label-lg mt-3">Your order is empty</p>
          <p className="text-ink-soft mt-1 text-sm">
            Tap + Add on anything you like. You&apos;ll send the order on WhatsApp.
          </p>
          {!acceptingOrders && (
            <p className="bg-butter mt-4 rounded-xl px-3 py-2 text-sm font-medium">
              This shop is not taking orders right now.
            </p>
          )}
        </div>
      ) : (
        <OrderForm storeHandle={storeHandle} acceptingOrders={acceptingOrders} compact />
      )}
      {cart.count === 0 && <div className="h-5" />}
    </div>
  );
}

/** Cart lines + buyer details. Submits to the placeOrder Server Action, then opens WhatsApp. */
function OrderForm({
  storeHandle,
  acceptingOrders,
  compact = false,
}: {
  storeHandle: string;
  acceptingOrders: boolean;
  compact?: boolean;
}) {
  const cart = useCart();
  const form = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  // Prefill from the last order on this device, after hydration (localStorage isn't on the server).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BUYER_KEY) ?? "{}") as Record<string, string>;
      for (const [k, v] of Object.entries(saved)) {
        const input = form.current?.elements.namedItem(k);
        if (input instanceof HTMLInputElement && !input.value) input.value = v;
      }
    } catch {}
  }, []);

  function submit(formData: FormData) {
    const buyer = {
      name: String(formData.get("name") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      area: String(formData.get("area") ?? ""),
      city: String(formData.get("city") ?? ""),
    };
    start(async () => {
      const res = await placeOrder({
        storeHandle,
        items: cart.lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        buyer,
        note: String(formData.get("note") ?? ""),
      });
      if (!res.ok) {
        setError(res.error);
        setFieldErrors(res.fieldErrors ?? {});
        return;
      }
      try {
        localStorage.setItem(BUYER_KEY, JSON.stringify(buyer));
      } catch {}
      cart.clear();
      window.location.href = res.data.whatsappUrl;
    });
  }

  const field = compact ? "min-h-11 py-2 text-[15px] rounded-xl" : "";

  return (
    <form ref={form} action={submit}>
      <ul className={cx("mt-3 flex flex-col gap-2", !compact && "mt-4")}>
        {cart.lines.map((l) => (
          <li key={l.productId} className="bg-cream/70 flex items-center gap-3 rounded-xl p-2.5 pl-3">
            <div className="min-w-0 flex-1">
              <p className="text-label-lg truncate">{l.name}</p>
              <p className="text-ink-soft text-xs">
                {formatINR(l.pricePaise * l.quantity)}
                {l.quantity > 1 && (
                  <span className="opacity-75">
                    {" "}
                    ({formatINR(l.pricePaise)} × {l.quantity})
                  </span>
                )}
              </p>
            </div>
            <QuantityStepper
              size="sm"
              value={l.quantity}
              label={l.name}
              onChange={(q) => cart.setQuantity(l.productId, q)}
              className="bg-surface"
            />
          </li>
        ))}
      </ul>

      <div className="border-line mt-3 flex items-baseline justify-between border-t pt-3">
        <span className="text-ink-soft text-sm">Total</span>
        <span className="text-price text-brand">{formatINR(cart.totalPaise)}</span>
      </div>

      <h3 className={cx("text-label-lg mt-5", !compact && "text-headline-sm")}>Your details</h3>
      <div className={cx("mt-2.5 grid gap-3", compact ? "grid-cols-2" : "grid-cols-1 gap-4")}>
        <Field
          wrapperClassName="col-span-full"
          className={field}
          label="Your name"
          name="name"
          required
          autoComplete="name"
          error={fieldErrors["buyer.name"]}
        />
        <Field
          wrapperClassName="col-span-full"
          className={field}
          label="WhatsApp number"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="98765 43210"
          required
          error={fieldErrors["buyer.phone"]}
        />
        <Field className={field} label="Area" name="area" placeholder="e.g. Mira Road East" optional={!compact} />
        <Field className={field} label="City" name="city" autoComplete="address-level2" optional={!compact} />
        <Field
          wrapperClassName="col-span-full"
          className={field}
          label="Note for the shop"
          name="note"
          maxLength={1000}
          placeholder="Less sugar, please"
          optional
        />
      </div>

      {error && (
        <p className="bg-danger-soft text-danger mt-4 rounded-xl p-3 text-sm font-medium" role="alert">
          {error}
        </p>
      )}

      {/* Pinned to the bottom of the sheet / panel so the main action is always in reach. */}
      <div className="bg-surface sticky bottom-0 mt-4 pt-2 pb-4">
        <Button variant="whatsapp" size="lg" block disabled={pending || !acceptingOrders}>
          <WhatsAppIcon className="size-5" />
          {!acceptingOrders
            ? "Shop is not taking orders"
            : pending
              ? "Sending…"
              : `Send order on WhatsApp · ${formatINR(cart.totalPaise)}`}
        </Button>
        <p className="text-ink-soft mt-2 text-center text-xs leading-relaxed">
          WhatsApp opens with your order written for you. Just press <strong>Send</strong>.
        </p>
      </div>
    </form>
  );
}
