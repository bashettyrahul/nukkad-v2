import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };

/** Razorpay redirects here after payment. Shows no order data (the link is guessable by design). */
export default function OrderThanksPage({ params }: PageProps<"/order/[code]">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-16 text-center">
      <h1 className="text-2xl font-bold">Thank you!</h1>
      <Suspense>
        {params.then(({ code }) => (
          <p className="text-ink-soft mt-3">
            We&apos;ve received your payment for order <strong>#{code.slice(0, 8).toUpperCase()}</strong>. The shop will
            confirm on WhatsApp.
          </p>
        ))}
      </Suspense>
      <Link href="/" className="text-brand mt-8 text-sm">
        Back to Nukkad
      </Link>
    </main>
  );
}
