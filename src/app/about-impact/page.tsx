import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/landing/Navbar";
import CoastalFooter from "@/components/landing/CoastalFooter";
import { TideDivider, TideMark } from "@/components/motion/TideLine";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Community Impact" };

export default async function AboutImpactPage() {
  const overview = await getOverview();
  const byBarangay = new Map<string, number>();
  for (const w of overview.workers) {
    byBarangay.set(w.barangay, (byBarangay.get(w.barangay) ?? 0) + 1);
  }
  const barangays = [...byBarangay.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <main id="main" className="surface-sand min-h-screen">
      <Navbar />
      <section className="mx-auto max-w-[1380px] px-5 pt-32 pb-20 sm:px-8">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#1F7A8C]">
          (01) Society &amp; Community Development · AVEN
        </p>
        <h1 className="mt-3 max-w-4xl font-display text-[clamp(2.4rem,6vw,4.7rem)] font-semibold leading-[0.96] text-[var(--fg-heading)]">
          Tourism only succeeds when the <em className="italic font-normal text-[#1F7A8C]">barangay</em> thrives with it.
        </h1>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-[14px] border border-[var(--hairline-strong)] bg-[#F8F5EE] p-2 shadow-tide">
              <img
                src="/images/aven-resort-aerial.jpg"
                alt="AVEN Baybayin Cove Resort aerial view"
                className="duotone-aven aspect-[16/9] w-full rounded-[6px] object-cover"
              />
              <p className="mt-2 px-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#0B2A3A]">
                AVEN · Baybayin Cove Resort · Sitio Dalampasigan, Brgy. Look
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-6 lg:col-span-5">
            <div className="surface-paper rounded-[14px] p-6">
              <TideMark color="#FF6B4A" />
              <h2 className="mt-4 font-display text-[22px] font-semibold text-[var(--fg-heading)]">
                Why AVEN replaced paper logs
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.68] text-[var(--fg)]">
                Before IS SYSTEM, attendance at coastal resorts relied on handwritten notebooks.
                Late arrivals went uncoached, double shifts piled onto the same reliable workers,
                and payroll disputes eroded trust between resort operators and local families.
                Today, <strong>{overview.stats.localHirePct}%</strong> of AVEN&apos;s 40 staff live right in Brgy. Look and Sitio Dalampasigan.
              </p>
            </div>

            <div className="surface-paper rounded-[14px] p-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">
                Local Residency Ledger (40 staff)
              </p>
              <ul className="mt-4 space-y-3">
                {barangays.map(([name, count]) => (
                  <li key={name}>
                    <div className="flex justify-between font-mono text-[12px]">
                      <span>{name}</span>
                      <strong>{count} staff</strong>
                    </div>
                    <div className="mt-1.5 h-2 rounded-[2px] bg-[var(--surface-muted)]">
                      <div
                        className="h-full rounded-[2px] bg-[#1F7A8C]"
                        style={{ width: `${(count / overview.workers.length) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="my-16">
          <TideDivider drawOnScroll stroke="#1F7A8C" opacity={0.4} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="font-display text-[22px] text-[var(--fg-heading)]">
            See the live workforce evidence inside AVEN Operations.
          </p>
          <Link
            href="/app/planning"
            className="inline-flex h-12 items-center rounded-full bg-[#0B2A3A] px-6 text-[13.5px] font-semibold text-[#F8F5EE]"
          >
            Open Workforce Planning
          </Link>
        </div>
      </section>
      <CoastalFooter />
    </main>
  );
}
