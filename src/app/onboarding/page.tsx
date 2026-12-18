import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Worker onboarding",
  description:
    "Enrol a local resort worker, assign their zone, set a starting rate and issue a digital ID with a four-digit attendance PIN.",
};

export default async function OnboardingPage() {
  const overview = await getOverview();

  return (
    <main
      id="main"
      className="relative min-h-screen overflow-hidden bg-ocean-900 px-5 py-10 sm:px-8 sm:py-16"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage: "url(/images/coast-2.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(4,18,31,0.96)_0%,rgba(4,18,31,0.82)_50%,rgba(232,193,114,0.14)_100%)]"
        aria-hidden
      />

      <div className="relative mx-auto w-full max-w-3xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-pearl-200/70 transition-colors hover:text-seafoam-200"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Back to the shoreline
        </Link>

        <div className="mt-6 flex flex-col gap-2">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-seafoam-300/80">
            Community hiring
          </p>
          <h1 className="font-display text-[clamp(1.9rem,4.4vw,2.8rem)] font-bold leading-[1.04] tracking-[-0.03em] text-pearl-50">
            Onboard a local worker,
            <br />
            <span className="text-gradient">issue a digital ID.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-pearl-200/70">
            Four short steps: identity, posting, credentials, then the badge. The
            worker leaves with a PIN and can clock in offline from their first
            shift.
          </p>
        </div>

        <div className="mt-9">
          <OnboardingWizard zones={overview.zones} />
        </div>
      </div>
    </main>
  );
}
