"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { formatINR } from "@/lib/money";
import { placeOrder } from "../actions";
import { useCart } from "./cart";

const BUYER_KEY = "nukkad:buyer";

/** Sticky cart bar + checkout sheet. Submits to the placeOrder Server Action, then opens WhatsApp. */
export function CheckoutBar({ storeHandle, acceptingOrders }: { storeHandle: string; acceptingOrders: boolean }) {
  const cart = useCart();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  if (cart.count === 0) return null;

  const savedBuyer = (() => {
    try {
      return JSON.parse(localStorage.getItem(BUYER_KEY) ?? "{}") as Record<string, string>;
    } catch {
      return {};
    }
  })();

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
      setOpen(false);
      window.location.href = res.data.whatsappUrl;
    });
  }

  return (
    <>
      <div className="border-line fixed inset-x-0 bottom-0 z-20 border-t bg-white p-3">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div>
            <div className="text-ink-soft text-sm">
              {cart.count} item{cart.count > 1 ? "s" : ""}
            </div>
            <div className="font-bold">{formatINR(cart.totalPaise)}</div>
          </div>
          <Button onClick={() => setOpen(true)} disabled={!acceptingOrders}>
            {acceptingOrders ? "Order on WhatsApp" : "Not taking orders"}
          </Button>
        </div>
      </div>

      {open && (
        <div
          className="bg-ink/40 fixed inset-0 z-30 flex items-end justify-center sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <form action={submit} className="w-full max-w-md rounded-t-2xl bg-white p-5 sm:rounded-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Your details</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-ink-soft" aria-label="Close">
                ✕
              </button>
            </div>
            <div className="mt-4 flex flex-col gap-3">
              <Field
                label="Name"
                name="name"
                required
                defaultValue={savedBuyer.name}
                error={fieldErrors["buyer.name"]}
              />
              <Field
                label="Mobile number"
                name="phone"
                type="tel"
                inputMode="tel"
                required
                defaultValue={savedBuyer.phone}
                error={fieldErrors["buyer.phone"]}
              />
              <Field label="Area / locality" name="area" defaultValue={savedBuyer.area} />
              <Field label="City" name="city" defaultValue={savedBuyer.city} />
              <Field label="Note for the seller (optional)" name="note" maxLength={1000} />
            </div>
            {error && <p className="text-danger mt-3 text-sm">{error}</p>}
            <Button className="mt-5 w-full" disabled={pending}>
              {pending ? "Placing order…" : `Send order · ${formatINR(cart.totalPaise)}`}
            </Button>
            <p className="text-ink-soft mt-2 text-center text-xs">The final amount is confirmed by the shop.</p>
          </form>
        </div>
      )}
    </>
  );
}
