import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-16 text-center">
      <h1 className="text-2xl font-bold">We couldn&apos;t find that shop</h1>
      <p className="text-ink-soft mt-2">Check the link, or ask the seller to share it again.</p>
      <Link href="/" className="text-brand mt-6">
        Go to Nukkad
      </Link>
    </main>
  );
}
