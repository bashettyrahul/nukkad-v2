import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

const STEP_LABELS = ["Basics", "First item", "Go live"] as const;

/** Top bar + 3-step progress shared by the onboarding screens. */
export function OnboardingHeader({
  step,
  backHref,
  aside,
}: {
  step: 1 | 2 | 3;
  backHref?: string;
  /** Right-hand action, e.g. "Skip for now". */
  aside?: ReactNode;
}) {
  return (
    <header className="bg-paper/85 sticky top-0 z-30 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-2 lg:px-6">
        <div className="flex items-center gap-1">
          {backHref ? (
            <Link
              href={backHref}
              aria-label="Go back"
              className="hover:bg-cream flex size-11 items-center justify-center rounded-full"
            >
              <ArrowLeft className="size-[22px]" />
            </Link>
          ) : (
            <span className="w-2" />
          )}
          <span className="text-headline-sm text-brand font-bold">Nukkad</span>
          <span className="bg-cream text-ink-soft text-label-sm ml-1.5 rounded-full px-2 py-0.5">Seller</span>
        </div>
        {aside}
      </div>
      <div className="bg-line/70 h-1.5 w-full">
        <div
          className="bg-brand h-full rounded-r-full transition-[width] duration-500"
          style={{ width: `${(step / 3) * 100}%` }}
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={step}
          aria-label={`Step ${step} of 3`}
        />
      </div>
    </header>
  );
}

export function StepIntro({ step, title, children }: { step: 1 | 2 | 3; title: string; children: ReactNode }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-label-sm text-brand flex items-center gap-1.5 uppercase">
          <span className="bg-brand size-2 animate-pulse rounded-full" />
          Step {step} of 3
        </span>
        <span className="bg-cream text-ink-soft text-label-sm rounded-full px-2 py-0.5">{STEP_LABELS[step - 1]}</span>
      </div>
      <h1 className="text-headline-xl lg:text-headline-lg mt-2 text-[1.75rem] leading-9">{title}</h1>
      <p className="text-ink-soft mt-1.5 text-[15px] leading-relaxed">{children}</p>
    </div>
  );
}

/** Placeholder while the seller's shop loads. */
export function StepSkeleton() {
  return (
    <div className="mt-6 flex animate-pulse flex-col gap-5" aria-busy="true" aria-label="Loading">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-2">
          <div className="bg-line/70 h-4 w-32 rounded" />
          <div className="bg-line/50 h-[52px] rounded-2xl" />
        </div>
      ))}
    </div>
  );
}
