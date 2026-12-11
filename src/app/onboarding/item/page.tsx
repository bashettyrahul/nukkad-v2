import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { FirstItemForm } from "@/modules/products/components/first-item-form";
import { getMyStore } from "@/modules/stores/queries";
import { storeCategory } from "@/modules/stores/schemas";
import { OnboardingHeader, StepIntro, StepSkeleton } from "../shell";

export const metadata: Metadata = { title: "Add your first item" };

export default function OnboardingItemPage() {
  return (
    <>
      <OnboardingHeader
        step={2}
        aside={
          <Link
            href="/onboarding/live"
            className="text-ink-soft hover:text-brand text-label-md flex h-11 items-center px-3"
          >
            Skip for now
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-5 lg:max-w-4xl lg:pt-10 lg:pb-16">
        <div className="lg:max-w-xl">
          <StepIntro step={2} title="Add your first item">
            Customers can order as soon as there&apos;s something in your shop. You can add more later.
          </StepIntro>
        </div>
        <Suspense fallback={<StepSkeleton />}>
          <ItemStep />
        </Suspense>
      </main>
    </>
  );
}

async function ItemStep() {
  await connection(); // the session check reads the clock; keep it out of the prerender
  const store = await getMyStore();
  if (!store) redirect("/onboarding");
  return <FirstItemForm fallbackEmoji={storeCategory(store.category).emoji} nextHref="/onboarding/live" />;
}
