import Link from "next/link";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { productEmoji } from "@/modules/products/components/product-visual";
import { storeTheme } from "@/modules/stores/components/store-header";
import { listShowcaseStores } from "@/modules/stores/queries";
import { storeCategory } from "@/modules/stores/schemas";

const DEMO_SHOP = "/homebakery";

const sellerTypes = [
  "🧁 Home bakers",
  "🍱 Tiffin services",
  "💍 Jewellery",
  "🕯️ Candles & decor",
  "🥗 Health food",
  "👗 Boutiques",
  "🧴 Herbal oils",
  "🥛 Dairy",
  "🧶 Handmade",
  "🎂 Custom cakes",
];

const steps = [
  { icon: "📝", title: "Tell us about your shop", body: "Your shop name, city and WhatsApp number. No documents." },
  { icon: "📷", title: "Add your items", body: "A photo, a name and a price. That's all." },
  { icon: "🔗", title: "Share your link", body: "Put it on WhatsApp status, Instagram bio or society groups." },
  { icon: "💬", title: "Get orders on WhatsApp", body: "Customers tap Order. The full order arrives in your chat." },
];

const features = [
  { icon: "🏪", title: "Your own shop link", body: "nukkad.app/your-shop. Easy to remember, easy to share." },
  { icon: "📸", title: "Photos and prices", body: "No more “price kya hai?”. Customers see everything." },
  { icon: "🛒", title: "Order many items", body: "Customers fill a cart and send one neat WhatsApp message." },
  { icon: "💸", title: "UPI payments", body: "Customers pay with GPay, PhonePe or Paytm." },
  { icon: "📊", title: "See your sales", body: "New orders, total sales and your best seller, all in one place." },
  { icon: "📱", title: "Works on any phone", body: "Nothing to download. If it has WhatsApp, it works." },
];

const faqs = [
  {
    q: "Do I need a website or a computer?",
    a: "No. You can set up everything from your phone in about 5 minutes. Nukkad gives you a ready shop page.",
  },
  {
    q: "Is it really free?",
    a: "Yes, it is free to start. Create your shop, add items and take orders without paying anything.",
  },
  {
    q: "My customers don't like apps. Will this work?",
    a: "Yes. Customers just open your link. There is no app and no login for them. Orders go through WhatsApp, which they already use.",
  },
  {
    q: "How do I get paid?",
    a: "Customers can pay you by UPI, or you can collect cash on delivery as you do today. You decide.",
  },
  {
    q: "Can I change prices or hide an item later?",
    a: "Yes, anytime. Changes show on your shop link straight away.",
  },
];

export default function Home() {
  return (
    <div className="text-ink flex-1">
      <header className="border-line/70 bg-paper/90 sticky top-0 z-40 border-b backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <Link href="/" className="flex items-center gap-2 text-xl font-bold">
            <span
              className="bg-brand flex size-9 items-center justify-center rounded-xl text-lg text-white"
              aria-hidden
            >
              N
            </span>
            Nukkad
          </Link>
          <div className="text-ink-soft hidden gap-7 font-medium md:flex">
            <a href="#how" className="hover:text-ink">
              How it works
            </a>
            <a href="#shops" className="hover:text-ink">
              Sample shops
            </a>
            <a href="#faq" className="hover:text-ink">
              Questions
            </a>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/login" className={`${buttonClass("ghost")} px-3`}>
              Log in
            </Link>
            <span className="hidden sm:block">
              <Link href="/login" className={buttonClass("primary")}>
                Start free
              </Link>
            </span>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="overflow-hidden px-4 pt-12 sm:pt-20">
          <div className="mx-auto max-w-5xl text-center">
            <p className="bg-accent-soft text-ink inline-block rounded-full px-4 py-1.5 font-semibold">
              🇮🇳 Har seller ka apna nukkad
            </p>
            <h1 className="mx-auto mt-5 max-w-3xl text-5xl leading-[1.05] font-bold tracking-tight sm:text-7xl">
              Your shop.
              <br />
              <span className="text-brand">One link.</span>
            </h1>
            <p className="text-ink-soft mx-auto mt-5 max-w-xl text-xl leading-relaxed sm:text-2xl">
              Customers see your items, tap <strong className="text-ink">Order</strong>, and the order comes to your{" "}
              <strong className="text-ink">WhatsApp</strong>.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/login" className={`${buttonClass("primary", "lg")} w-full sm:w-auto`}>
                Create my free shop →
              </Link>
              <Link href={DEMO_SHOP} className={`${buttonClass("secondary", "lg")} w-full sm:w-auto`}>
                👀 See a sample shop
              </Link>
            </div>
            <ul className="text-ink-soft mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 font-medium">
              <li>✅ Free to start</li>
              <li>✅ No app to download</li>
              <li>✅ Ready in 5 minutes</li>
            </ul>
          </div>

          <PhoneMock />
        </section>

        {/* Who it's for: a gentle moving strip */}
        <section className="border-line bg-cream overflow-hidden border-y py-4" aria-label="Who uses Nukkad">
          <div className="animate-marquee flex w-max gap-3">
            {[...sellerTypes, ...sellerTypes].map((s, i) => (
              <span
                key={i}
                className="rounded-full bg-white px-4 py-2 font-semibold whitespace-nowrap"
                aria-hidden={i >= sellerTypes.length}
              >
                {s}
              </span>
            ))}
          </div>
        </section>

        {/* Sound familiar? */}
        <section className="px-4 py-20 sm:py-28">
          <div className="mx-auto max-w-5xl">
            <p className="text-brand text-center font-bold tracking-wide uppercase">Sound familiar?</p>
            <h2 className="mx-auto mt-3 max-w-3xl text-center text-3xl font-bold tracking-tight sm:text-5xl">
              Customers keep asking &ldquo;price kya hai?&rdquo;
            </h2>
            <div className="mt-12 grid gap-4 sm:grid-cols-2">
              <div className="rounded-card border-line border-2 bg-white p-6 sm:p-8">
                <p className="text-ink-soft font-bold">Today</p>
                <ul className="mt-4 space-y-4 text-lg">
                  <li>😓 Answering the same price question 20 times a day</li>
                  <li>😓 Sending the same photos again and again</li>
                  <li>😓 Writing orders in a notebook</li>
                  <li>😓 Orders lost in long chats</li>
                </ul>
              </div>
              <div className="rounded-card bg-brand p-6 text-white sm:p-8">
                <p className="font-bold text-white/80">With Nukkad</p>
                <ul className="mt-4 space-y-4 text-lg">
                  <li>✅ All items and prices on one page</li>
                  <li>✅ Send one link instead of 20 photos</li>
                  <li>✅ Every order saved for you</li>
                  <li>✅ Clear orders, straight to WhatsApp</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="bg-cream scroll-mt-16 px-4 py-20 sm:py-28">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-3xl font-bold tracking-tight sm:text-5xl">
              Open your shop in <span className="text-brand">4 easy steps</span>
            </h2>
            <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((s, i) => (
                <li key={s.title} className="rounded-card bg-white p-6">
                  <div className="flex items-center gap-3">
                    <span className="bg-brand flex size-10 items-center justify-center rounded-full text-lg font-bold text-white">
                      {i + 1}
                    </span>
                    <span className="text-3xl" aria-hidden>
                      {s.icon}
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl font-bold">{s.title}</h3>
                  <p className="text-ink-soft mt-2 text-lg leading-relaxed">{s.body}</p>
                </li>
              ))}
            </ol>
            <div className="mt-10 text-center">
              <Link href="/login" className={buttonClass("primary", "lg")}>
                Start step 1 now →
              </Link>
            </div>
          </div>
        </section>

        {/* Sample shops (live from the database) */}
        <section id="shops" className="scroll-mt-16 px-4 py-20 sm:py-28">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-3xl font-bold tracking-tight sm:text-5xl">Look inside real shops</h2>
            <p className="text-ink-soft mx-auto mt-4 max-w-xl text-center text-xl">
              Tap any shop to see what your customers will see. Try adding items to the cart!
            </p>
            <Suspense fallback={<ShopsSkeleton />}>
              <SampleShops />
            </Suspense>
          </div>
        </section>

        {/* Features */}
        <section className="bg-ink px-4 py-20 text-white sm:py-28">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-3xl font-bold tracking-tight sm:text-5xl">
              A proper shop.
              <br />
              <span className="text-accent">Without a website.</span>
            </h2>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <li key={f.title} className="rounded-card bg-white/[0.07] p-6">
                  <span className="text-4xl" aria-hidden>
                    {f.icon}
                  </span>
                  <h3 className="mt-3 text-xl font-bold">{f.title}</h3>
                  <p className="mt-2 text-lg text-white/75">{f.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-16 px-4 py-20 sm:py-28">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center text-3xl font-bold tracking-tight sm:text-5xl">Common questions</h2>
            <div className="mt-10 space-y-3">
              {faqs.map((f) => (
                <details key={f.q} className="group rounded-card border-line open:border-brand/40 border-2 bg-white">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="bg-paper flex size-9 shrink-0 items-center justify-center rounded-full text-xl transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="text-ink-soft px-5 pb-5 text-lg leading-relaxed">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="px-4 pb-28 sm:pb-32">
          <div className="rounded-card from-brand to-brand-strong mx-auto max-w-5xl bg-gradient-to-br px-6 py-16 text-center text-white sm:py-20">
            <h2 className="text-4xl font-bold tracking-tight sm:text-6xl">Apni dukaan. Apna nukkad.</h2>
            <p className="mx-auto mt-4 max-w-md text-xl text-white/85">Free to start. Ready in five minutes.</p>
            <Link
              href="/login"
              className="text-brand mt-8 inline-flex h-14 items-center rounded-2xl bg-white px-8 text-lg font-bold hover:bg-white/90"
            >
              Create my free shop →
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-line bg-cream border-t px-4 pt-10 pb-28 sm:pb-10">
        <div className="text-ink-soft mx-auto flex max-w-5xl flex-col gap-6 sm:flex-row sm:justify-between">
          <div>
            <p className="text-ink text-lg font-bold">Nukkad</p>
            <p className="mt-1 max-w-xs">
              India&apos;s neighbourhood marketplace, for every seller who deserves to be found.
            </p>
          </div>
          <div className="flex flex-col gap-2 font-medium">
            <Link href="/login" className="hover:text-ink">
              Create your shop
            </Link>
            <Link href={DEMO_SHOP} className="hover:text-ink">
              See a sample shop
            </Link>
            <Link href="/login" className="hover:text-ink">
              Seller log in
            </Link>
          </div>
        </div>
        <p className="text-ink-soft mx-auto mt-8 max-w-5xl text-sm">© 2026 Nukkad. Made with ❤️ in India.</p>
      </footer>

      {/* Always-visible main action on phones. */}
      <div className="border-line bg-paper/95 fixed inset-x-0 bottom-0 z-30 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
        <Link href="/login" className={`${buttonClass("primary", "lg")} w-full`}>
          Create my free shop →
        </Link>
      </div>
    </div>
  );
}

async function SampleShops() {
  const shops = await listShowcaseStores();
  if (shops.length === 0) {
    return (
      <p className="text-ink-soft mt-10 text-center">
        Sample shops are on their way.{" "}
        <Link href="/login" className="text-brand font-semibold">
          Be the first!
        </Link>
      </p>
    );
  }
  return (
    <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {shops.map((s) => {
        const cat = storeCategory(s.category);
        return (
          <li key={s.handle}>
            <Link
              href={`/${s.handle}`}
              className="rounded-card border-line group flex h-full flex-col overflow-hidden border-2 bg-white transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className={`flex h-24 items-end bg-gradient-to-br px-4 ${storeTheme(s.theme)}`}>
                <span className="border-paper -mb-7 flex size-14 items-center justify-center rounded-2xl border-4 bg-white text-3xl">
                  {cat.emoji}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4 pt-9">
                <p className="text-lg font-bold">{s.name}</p>
                {s.tagline && <p className="text-ink-soft line-clamp-1">{s.tagline}</p>}
                <p className="text-ink-soft mt-2 text-sm">
                  📍 {s.city} · {s.productCount} items
                </p>
                <span className="text-brand mt-auto pt-3 font-bold group-hover:underline">Visit shop →</span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ShopsSkeleton() {
  return (
    <div className="mt-10 grid animate-pulse grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="rounded-card bg-line h-56" />
      ))}
    </div>
  );
}

const demoItems = [
  { name: "Chocolate cake", price: "₹120", tint: "from-amber-100 to-orange-200" },
  { name: "Lotus Biscoff cheesecake", price: "₹80", tint: "from-rose-100 to-pink-200" },
  { name: "Classic tiramisu", price: "₹150", tint: "from-yellow-100 to-amber-200" },
  { name: "Sugar-free brownie", price: "₹90", tint: "from-lime-100 to-emerald-200" },
];

/** A CSS-only phone showing a sample storefront. No image assets needed. */
function PhoneMock() {
  return (
    <div className="mx-auto mt-14 w-[290px] sm:mt-16 sm:w-[330px]" aria-hidden>
      <div className="border-ink bg-ink rounded-t-[3rem] border-[10px] border-b-0 shadow-2xl">
        <div className="bg-paper overflow-hidden rounded-t-[2.3rem]">
          <div className="h-20 bg-gradient-to-br from-amber-200 via-orange-200 to-rose-200 pt-3">
            <div className="bg-ink mx-auto h-6 w-24 rounded-full" />
          </div>
          <div className="px-4 pb-6 text-left">
            <div className="border-paper -mt-7 flex size-14 items-center justify-center rounded-2xl border-4 bg-white text-3xl">
              🧁
            </div>
            <p className="mt-2 text-lg font-bold">Home Bakery</p>
            <p className="text-ink-soft text-xs">📍 Mira Bhayandar · Homemade with love</p>
            <div className="mt-3 flex gap-1.5 text-[11px] font-semibold">
              <span className="bg-ink rounded-full px-2.5 py-1 text-white">All</span>
              <span className="border-line rounded-full border bg-white px-2.5 py-1">Cakes</span>
              <span className="border-line rounded-full border bg-white px-2.5 py-1">Cheesecakes</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {demoItems.map((item, i) => (
                <div key={item.name} className="border-line overflow-hidden rounded-xl border bg-white">
                  <div
                    className={`flex aspect-[4/3] items-center justify-center bg-gradient-to-br text-3xl ${item.tint}`}
                  >
                    {productEmoji(item.name)}
                  </div>
                  <div className="p-2">
                    <p className="truncate text-[11px] font-semibold">{item.name}</p>
                    <p className="text-xs font-bold">{item.price}</p>
                    <div
                      className={`mt-1 rounded-md border py-0.5 text-center text-[10px] font-bold ${
                        i === 0 ? "border-brand bg-brand-soft text-brand" : "border-brand text-brand"
                      }`}
                    >
                      {i === 0 ? "−  1  +" : "+ Add"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-ink mt-3 flex items-center justify-between rounded-xl px-3 py-2 text-white">
              <span className="text-xs">
                1 item · <strong>₹120</strong>
              </span>
              <span className="bg-whatsapp text-ink rounded-lg px-2 py-1 text-[11px] font-bold">Order now</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
