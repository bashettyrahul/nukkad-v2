import { SearchX } from "lucide-react";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function OrderNotFound() {
  return (
    <section className="border-line bg-surface shadow-card rounded-card mx-auto flex max-w-md flex-col items-center gap-3 border p-8 text-center">
      <span className="bg-peach flex size-14 items-center justify-center rounded-2xl">
        <SearchX className="size-6" />
      </span>
      <h1 className="text-headline-md">Order not found</h1>
      <p className="text-ink-soft text-sm">This order doesn&apos;t exist, or it belongs to another shop.</p>
      <Link href="/dashboard/orders" className={buttonClass("primary", "md")}>
        Back to orders
      </Link>
    </section>
  );
}
