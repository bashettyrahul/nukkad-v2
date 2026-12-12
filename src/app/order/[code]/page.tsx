import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };

/**
 * Landing page after checkout or a payment redirect. Shows no order data (the link is guessable by
 * design) and never claims payment: a redirect is not proof of payment (finding V8). The seller
 * confirms payment, or a verified gateway webhook does.
 */
export default function OrderThanksPage({ params }: PageProps<"/order/[code]">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-16 text-center">
      <h1 className="text-2xl font-bold">Thank you!</h1>
      <Suspense>
        {params.then(({ code }) => (
          <p className="text-ink-soft mt-3">
            Your order <strong>#{code.slice(0, 8).toUpperCase()}</strong> has been sent to the shop. They will confirm
            the order and your payment on WhatsApp.
          </p>
        ))}
      </Suspense>
      <Link href="/" className="text-brand mt-8 text-sm">
        Back to Nukkad
      </Link>
    </main>
  );
}
