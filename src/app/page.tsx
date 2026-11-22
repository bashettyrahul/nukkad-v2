import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-10">
      <header className="flex items-center justify-between">
        <span className="text-xl font-bold">Nukkad</span>
        <Link href="/login" className="text-brand text-sm font-semibold">
          Seller login
        </Link>
      </header>

      <section className="mt-20 max-w-2xl">
        <h1 className="text-4xl leading-tight font-bold sm:text-5xl">
          Your shop, one link.
          <br />
          Orders and UPI payments on WhatsApp.
        </h1>
        <p className="text-ink-soft mt-5 text-lg">
          Built for home sellers and local businesses. Snap a photo, our AI writes the listing, share your link, and get
          paid.
        </p>
        <div className="mt-8 flex gap-3">
          <Link
            href="/login"
            className="bg-brand hover:bg-brand-strong inline-flex h-12 items-center rounded-xl px-6 font-semibold text-white"
          >
            Create your free shop
          </Link>
        </div>
      </section>
    </main>
  );
}
