import type { Metadata } from "next";
import Link from "next/link";
import WorkerApp from "@/components/worker/WorkerApp";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Mobile Worker PWA",
  description:
    "AVEN · Baybayin Cove mobile attendance with Slide-to-Clock-In, 150m cove geofence, offline sync, and schedule view.",
};

export default async function MobileWorkerPage() {
  const overview = await getOverview();
  return (
    <div className="min-h-screen surface-sand lg:flex lg:items-center lg:justify-center lg:gap-12 lg:px-8 lg:py-10">
      {/* Desktop context marginalia beside phone frame */}
      <aside className="hidden max-w-sm lg:block">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#1F7A8C]">
          AVEN · Mobile Worker PWA (/m)
        </p>
        <h1 className="mt-3 font-display text-[36px] font-semibold leading-[1.02] text-[var(--fg-heading)]">
          Built for wet hands and bright cove glare.
        </h1>
        <p className="mt-4 text-[14.5px] leading-[1.68] text-[var(--fg)]">
          On mobile phones this opens full-bleed as an installable PWA. On desktop,
          test Mang Berto&apos;s <strong>Slide-to-Clock-In</strong>, 150m geofence radar,
          4-digit PIN (demo: <span className="font-mono font-bold">1042</span>), and
          Taglish schedule inside the device frame.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/app/dashboard"
            className="inline-flex h-10 items-center rounded-full bg-[#0B2A3A] px-5 text-[12.5px] font-semibold text-[#F8F5EE]"
          >
            Back to Operations App
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-[2px] border border-[var(--hairline-strong)] px-4 text-[12.5px] font-semibold text-[var(--fg-heading)]"
          >
            Shoreline Home
          </Link>
        </div>
      </aside>

      {/* Phone frame on desktop, full-bleed on mobile */}
      <div className="w-full lg:h-[820px] lg:w-[412px] lg:overflow-y-auto lg:rounded-[38px] lg:border-[8px] lg:border-[#0B2A3A] lg:shadow-tide-lg no-scrollbar">
        <WorkerApp initial={overview} />
      </div>
    </div>
  );
}
