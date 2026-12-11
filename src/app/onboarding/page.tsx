import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { publicEnv } from "@/lib/env";
import { CreateStoreForm } from "@/modules/stores/components/create-store-form";
import { getMyStore } from "@/modules/stores/queries";
import { OnboardingHeader, StepIntro, StepSkeleton } from "./shell";

export const metadata: Metadata = { title: "Set up your shop" };

export default function OnboardingShopPage() {
  return (
    <>
      <OnboardingHeader step={1} />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-5 lg:pt-10 lg:pb-16">
        <StepIntro step={1} title="Tell us about your shop">
          This is what your customers will see when they open your shop link.
        </StepIntro>
        <Suspense fallback={<StepSkeleton />}>
          <ShopStep />
        </Suspense>
      </main>
    </>
  );
}

async function ShopStep() {
  await connection(); // the session check reads the clock; keep it out of the prerender
  // One shop per seller for now: if it already exists, carry on from step 2.
  if (await getMyStore()) redirect("/onboarding/item");
  return <CreateStoreForm host={new URL(publicEnv.NEXT_PUBLIC_SITE_URL).host} />;
}
