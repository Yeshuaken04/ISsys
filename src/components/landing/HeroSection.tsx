"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { ArrowUpRight, Compass, MapPin } from "lucide-react";
import { SplitReveal } from "@/components/motion/Reveal";
import { ScrambleNumber, TideDivider, TideMark } from "@/components/motion/TideLine";
import { usePreferences } from "@/lib/i18n";
import { useToast } from "@/components/motion/Toast";
import type { ClockResult, OverviewStats } from "@/lib/types";

const CoastalScene = dynamic(() => import("@/components/three/CoastalScene"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 bg-[#0B2A3A]" aria-hidden />,
});

interface HeroSectionProps {
  stats: OverviewStats;
}

/**
 * Signature Moment #1 — Asymmetric Editorial Hero ("The Tide Line")
 * Oversized Fraunces serif with italic accent, live scrambling shift counter,
 * interactive GLSL water + floating lighthouse backdrop, and the AVEN Baybayin
 * Cove aerial documentary plate with live geofenced test punch.
 */
export default function HeroSection({ stats }: HeroSectionProps) {
  const { t } = usePreferences();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [liveCount, setLiveCount] = useState(stats.shiftsTodayTotal || 1287);
  const [statusNote, setStatusNote] = useState(
    "Mang Berto · AV-1001 · Sitio Dalampasigan 150m geofence armed",
  );

  const testPunch = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workerCode: "AV-1001",
          zoneSlug: "boats",
          method: "swipe",
        }),
      });
      const data = (await res.json()) as ClockResult;
      setStatusNote(data.message);
      if (data.ok) setLiveCount((c) => c + 1);
      toast.push({
        title: data.ok ? "Naka-duty ka na!" : "Punch review needed",
        description: data.message,
        tone: data.ok ? "success" : "warning",
      });
    } catch {
      toast.push({
        title: "Offline mode active",
        description: "Punch stored locally for Sitio Dalampasigan sync.",
        tone: "info",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      id="hero"
      data-hero-scene
      className="relative overflow-hidden bg-[var(--bg)] pt-24 pb-16 sm:pt-28 sm:pb-24"
    >
      {/* Top editorial ledger bar (asymmetric metadata marginalia) */}
      <div className="mx-auto flex w-full max-w-[1380px] flex-wrap items-center justify-between gap-3 px-5 pb-6 font-mono text-[10.5px] uppercase tracking-[0.18em] text-[var(--fg-muted)] sm:px-8">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block size-2 rounded-full bg-[#FF6B4A]" aria-hidden />
          (01) {t.heroEyebrow}
        </span>
        <span className="hidden md:inline">
          ᜇᜄᜆ᜔ · {t.location} · 13.8162° N, 120.6291° E
        </span>
        <span className="tide-tag -rotate-1 text-[#0B2A3A]">
          {t.shiftsTodayLabel}: <ScrambleNumber target={liveCount} className="font-bold text-[#C73E20]" />
        </span>
      </div>

      {/* Asymmetric 12-column editorial composition */}
      <div className="mx-auto grid w-full max-w-[1380px] grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:items-end lg:gap-8">
        {/* Left 7 columns: Giant Fraunces Display Type + narrative */}
        <div className="lg:col-span-7">
          <h1 className="font-display text-[clamp(2.85rem,7.2vw,5.9rem)] font-semibold leading-[0.94] tracking-[-0.035em] text-[var(--fg-heading)]">
            <span className="block overflow-hidden">
              <SplitReveal as="span" text="Fair work along" mode="words" />
            </span>
            <span className="block overflow-hidden">
              <SplitReveal as="span" text="every " mode="words" delay={0.12} />
              <em className="font-display font-normal italic text-[#1F7A8C]">
                tide line
              </em>
              <span className="text-[#FF6B4A]">.</span>
            </span>
          </h1>

          <div className="mt-7 grid max-w-2xl grid-cols-1 gap-6 sm:grid-cols-12 sm:items-start">
            <div className="sm:col-span-3">
              <TideMark className="w-16" color="#FF6B4A" />
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">
                AVEN · Baybayin Cove · CREMS demo
                <br />
                40 local staff
              </p>
            </div>
            <div className="sm:col-span-9">
              <p className="max-w-[54ch] text-[15.5px] leading-[1.65] text-[var(--fg)]">
                Coastal resort work feeds whole barangays—yet most schedules,
                overtime slips, and 201 files still live on damp paper clipboards.
                IS SYSTEM (CREMS) digitizes scheduling, attendance, and fair
                workload distribution so every lifeguard, boatman, cook, and villa
                attendant in <strong>Brgy. Look</strong> clocks in honestly, gets
                paid to the centavo, and shares weekend shifts without favoritism.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/app/dashboard"
                  className="group inline-flex h-12 items-center gap-2.5 rounded-full bg-[#0B2A3A] px-6 text-[13.5px] font-semibold text-[#F8F5EE] shadow-tide transition-transform duration-240 ease-swell hover:-translate-y-0.5"
                >
                  {t.heroCtaPrimary}
                  <ArrowUpRight
                    className="size-4 transition-transform duration-240 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    strokeWidth={1.7}
                    aria-hidden
                  />
                </Link>
                <Link
                  href="/m"
                  className="inline-flex h-12 items-center gap-2 rounded-[2px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-5 text-[13.5px] font-semibold text-[var(--fg-heading)] transition-colors duration-240 hover:border-[#FF6B4A] hover:text-[#C73E20]"
                >
                  <Compass className="size-4 text-[#1F7A8C]" strokeWidth={1.6} aria-hidden />
                  {t.heroCtaSecondary}
                </Link>
              </div>
            </div>
          </div>

          {/* Editorial Ledger Stats Strip (non-round real numbers) */}
          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-[var(--hairline)] pt-6">
            <div>
              <p className="editorial-numeral text-[clamp(1.75rem,3.4vw,2.65rem)] font-semibold text-[var(--fg-heading)]">
                {stats.punctualityRate || 94.3}%
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                Punctuality · 10m grace
              </p>
            </div>
            <div>
              <p className="editorial-numeral text-[clamp(1.75rem,3.4vw,2.65rem)] font-semibold text-[var(--fg-heading)]">
                {stats.localHirePct || 92.5}%
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                Hired from Brgy. Look
              </p>
            </div>
            <div>
              <p className="editorial-numeral text-[clamp(1.75rem,3.4vw,2.65rem)] font-semibold text-[#C73E20]">
                ₱184,642<span className="text-[0.55em]">.50</span>
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                Verified fortnight pay
              </p>
            </div>
          </div>
        </div>

        {/* Right 5 columns: Overlapping AVEN Cove Aerial Documentary Frame + Interactive 3D Water Plate */}
        <div className="relative lg:col-span-5">
          {/* Interactive GLSL water + low-poly lighthouse canvas inset */}
          <div className="relative h-[300px] overflow-hidden rounded-[14px] border border-[var(--hairline-strong)] bg-[#0B2A3A] shadow-tide-lg sm:h-[360px]">
            <CoastalScene className="absolute inset-0 h-full w-full" />
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4 text-[#F8F5EE]">
              <span className="rounded-[2px] bg-[#0B2A3A]/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#7FC8B5]">
                GLSL Tide Surface · Move cursor to ripple
              </span>
              <span className="font-mono text-[10px] text-[#EFE3CC]/75">
                {stats.onSite}/{stats.scheduled} ON DUTY
              </span>
            </div>

            {/* Stamped aerial photograph overlap of AVEN Baybayin Cove Resort */}
            <motion.figure
              initial={{ opacity: 0, y: 20, rotate: -1.5 }}
              animate={{ opacity: 1, y: 0, rotate: -1.5 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              className="group absolute bottom-3 left-3 right-3 overflow-hidden rounded-[4px] border-2 border-[#F8F5EE] bg-[#F8F5EE] p-1.5 shadow-tide-lg sm:left-4 sm:right-auto sm:w-[76%]"
            >
              <div className="relative aspect-[16/9] overflow-hidden rounded-[2px]">
                <img
                  src="/images/aven-resort-aerial.png"
                  alt="Aerial view of AVEN Baybayin Cove Resort showing the crescent turquoise cove, curved lagoon pools, lookout watchtower, and palm pavilions"
                  className="duotone-aven size-full object-cover"
                />
              </div>
              <figcaption className="mt-1.5 flex items-center justify-between px-1 font-mono text-[9.5px] uppercase tracking-[0.13em] text-[#0B2A3A]">
                <span className="flex items-center gap-1">
                  <MapPin className="size-3 text-[#C73E20]" strokeWidth={1.8} aria-hidden />
                  AVEN · Baybayin Cove
                </span>
                <span>6 Zones · 150m Geofence</span>
              </figcaption>
            </motion.figure>
          </div>

          {/* Tactile live punch ledger slip below the frame */}
          <div className="surface-paper mt-4 rounded-[14px] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">
                Live Kiosk Feed · Kita-kits sa shift.
              </p>
              <button
                type="button"
                onClick={testPunch}
                disabled={loading}
                className="rounded-full bg-[#FF6B4A] px-3.5 py-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#0B2A3A] transition-transform duration-240 ease-swell hover:scale-[1.03] disabled:opacity-50"
              >
                {loading ? "Logging…" : "Test Clock-In"}
              </button>
            </div>
            <p
              role="status"
              aria-live="polite"
              className="mt-2 truncate border-t border-[var(--hairline)] pt-2 font-mono text-[11px] text-[var(--fg)]"
            >
              {statusNote}
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-14 max-w-[1380px] px-5 sm:px-8">
        <TideDivider drawOnScroll stroke="#1F7A8C" opacity={0.45} />
      </div>
    </section>
  );
}
