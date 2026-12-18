"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ConciergeBell,
  Droplets,
  Sun,
  TrendingUp,
  Waves,
  Wind,
} from "lucide-react";
import Counter from "@/components/motion/Counter";
import { StatusPill } from "@/components/motion/Overlays";
import { SplitReveal } from "@/components/motion/Reveal";
import { overlapHours, useLiveOverview } from "@/lib/use-live";
import { ZONE_KIND_ICON, cn, relativeTime, round } from "@/lib/utils";
import type { OverviewPayload } from "@/lib/types";

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);

const HAZARDS = [
  {
    icon: Waves,
    title: "NE swell 0.6 m · moderate rip current",
    detail: "Lifeguards keep the red-yellow flags at 120 m from the tower.",
    tone: "border-sand-400/30 bg-sand-400/8 text-sand-100",
  },
  {
    icon: Droplets,
    title: "High tide 19:40 · 1.9 m",
    detail: "Beachfront dining and the boardwalk deck close from 18:30.",
    tone: "border-coral-400/30 bg-coral-400/8 text-coral-100",
  },
  {
    icon: Sun,
    title: "UV index 12 · 10:00–15:00",
    detail: "Rotation enforced for beach patrol and groundskeeping crews.",
    tone: "border-white/10 bg-white/[0.03] text-pearl-100",
  },
  {
    icon: Wind,
    title: "Signal No. 1 watch · 48 h outlook",
    detail: "MDRRMO advisory queued for broadcast if the track holds.",
    tone: "border-white/10 bg-white/[0.03] text-pearl-100",
  },
];

export default function HospitalityDashboard({ initial }: { initial: OverviewPayload }) {
  const { data } = useLiveOverview(initial);
  const { stats, zones, shifts, broadcasts } = data;

  /** Coverage per hour across the whole property. */
  const load = useMemo(() => {
    const totalCapacity = zones.reduce((acc, z) => acc + z.capacity, 0) || 1;
    return HOURS.map((hour) => {
      let heads = 0;
      for (const shift of shifts) {
        if (overlapHours(shift.startTime, shift.endTime, hour, hour + 1) > 0) heads += 1;
      }
      return { hour, heads, ratio: Math.min(1, heads / totalCapacity) };
    });
  }, [shifts, zones]);

  const peak = Math.max(...load.map((l) => l.heads), 1);
  const surges = load.filter((l) => l.heads / peak >= 0.72);

  /** Guest-to-staff gauge: 0 → 16 guests per on-site worker. */
  const ratio = stats.guestToStaff;
  const gaugeMax = 16;
  const pct = Math.min(1, ratio / gaugeMax);
  const angle = -90 + pct * 180;
  const radius = 78;
  const circumference = Math.PI * radius;

  const criticals = broadcasts.filter((b) => b.severity !== "info");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-seafoam-300/80">
          Hospitality operations
        </p>
        <h2 className="mt-1.5 font-display text-[clamp(1.6rem,3.4vw,2.2rem)] font-bold leading-tight tracking-[-0.03em] text-pearl-50">
          <SplitReveal as="span" text="Guest flow, staffing and shoreline risk" mode="words" />
        </h2>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1.35fr]">
        {/* Guest-to-staff gauge */}
        <section className="glass rounded-4xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-[15px] font-semibold tracking-tight text-pearl-50">
              Live guest-to-staff ratio
            </h3>
            <StatusPill
              className={
                ratio > 9
                  ? "border-coral-400/40 bg-coral-400/10 text-coral-200"
                  : "border-seafoam-500/35 bg-seafoam-500/12 text-seafoam-200"
              }
              dot={ratio > 9 ? "bg-coral-400" : "bg-seafoam-400"}
            >
              {ratio > 9 ? "Understaffed" : "Healthy"}
            </StatusPill>
          </div>

          <div className="relative mt-4 flex flex-col items-center">
            <svg viewBox="0 0 220 130" className="w-full max-w-[300px]" role="img" aria-label={`${ratio} guests per on-site worker`}>
              <defs>
                <linearGradient id="gauge" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#00D4B2" />
                  <stop offset="58%" stopColor="#E8C172" />
                  <stop offset="100%" stopColor="#FF8A5B" />
                </linearGradient>
              </defs>

              <path
                d={`M ${110 - radius} 110 A ${radius} ${radius} 0 0 1 ${110 + radius} 110`}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <motion.path
                d={`M ${110 - radius} 110 A ${radius} ${radius} 0 0 1 ${110 + radius} 110`}
                fill="none"
                stroke="url(#gauge)"
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: circumference * (1 - pct) }}
                transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
              />

              <motion.g
                initial={{ rotate: -90 }}
                animate={{ rotate: angle }}
                transition={{ type: "spring", stiffness: 120, damping: 16 }}
                style={{ originX: "110px", originY: "110px" }}
              >
                <line x1="110" y1="110" x2="110" y2="46" stroke="#FBFFFE" strokeWidth="3" strokeLinecap="round" />
                <circle cx="110" cy="46" r="4" fill="#E8C172" />
              </motion.g>
              <circle cx="110" cy="110" r="8" fill="#E8C172" />
              <circle cx="110" cy="110" r="3.5" fill="#04121F" />

              <text x="30" y="126" fill="rgba(242,248,249,0.45)" fontSize="10" fontFamily="ui-monospace, monospace">
                0
              </text>
              <text x="182" y="126" fill="rgba(242,248,249,0.45)" fontSize="10" fontFamily="ui-monospace, monospace">
                {gaugeMax}
              </text>
            </svg>

            <div className="-mt-6 text-center">
              <p className="font-display text-[38px] font-bold leading-none tracking-tight text-pearl-50">
                <Counter to={ratio} decimals={1} duration={1.6} />
              </p>
              <p className="mt-1.5 text-[12px] text-pearl-200/60">
                guests per on-site worker · {stats.onSite} crew active
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2.5 border-t border-white/8 pt-4">
            {[
              { label: "Scheduled", value: stats.scheduled },
              { label: "Late", value: stats.late },
              { label: "Overtime", value: stats.overtime },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/8 bg-white/[0.03] px-3 py-2.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-pearl-200/45">
                  {item.label}
                </p>
                <p className="mt-1 font-display text-lg font-bold text-pearl-50">
                  <Counter to={item.value} duration={1.2} />
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Surge tracker */}
        <section className="glass rounded-4xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-[15px] font-semibold tracking-tight text-pearl-50">
                Surge-hour alert tracker
              </h3>
              <p className="mt-1 text-[12px] text-pearl-200/55">
                Head-count on duty through the service day. Highlighted hours are
                surge windows.
              </p>
            </div>
            <StatusPill className="border-sand-400/35 bg-sand-400/10 text-sand-200" dot="bg-sand-400">
              {surges.length} surge hours
            </StatusPill>
          </div>

          <div className="mt-6 flex h-[190px] items-end gap-1.5">
            {load.map((slot, index) => {
              const height = Math.max(6, (slot.heads / peak) * 100);
              const surge = slot.heads / peak >= 0.72;
              return (
                <div key={slot.hour} className="group relative flex flex-1 flex-col items-center gap-1.5">
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: `${height}%`, opacity: 1 }}
                    transition={{ duration: 0.7, delay: index * 0.03, ease: [0.22, 1, 0.36, 1] }}
                    className={cn(
                      "w-full rounded-t-lg transition-all duration-300",
                      surge
                        ? "bg-gradient-to-t from-sand-500/40 to-sand-300"
                        : "bg-gradient-to-t from-seafoam-700/40 to-seafoam-400/80",
                    )}
                  />
                  <span className="font-mono text-[9px] text-pearl-200/35">
                    {slot.hour % 3 === 0 ? String(slot.hour).padStart(2, "0") : ""}
                  </span>
                  <span className="pointer-events-none absolute -top-8 z-20 hidden whitespace-nowrap rounded-lg border border-white/12 bg-ocean-950/95 px-2 py-1 font-mono text-[10px] text-pearl-100 group-hover:block">
                    {String(slot.hour).padStart(2, "0")}:00 · {slot.heads} crew
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-2 border-t border-white/8 pt-4">
            {surges.slice(0, 6).map((slot) => (
              <span
                key={slot.hour}
                className="inline-flex items-center gap-1.5 rounded-full border border-sand-400/30 bg-sand-400/8 px-2.5 py-1 font-mono text-[10.5px] text-sand-100"
              >
                <TrendingUp className="size-3" aria-hidden />
                {String(slot.hour).padStart(2, "0")}:00 · {slot.heads} crew
              </span>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        {/* Beachfront hazard board */}
        <section className="glass rounded-4xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-[15px] font-semibold tracking-tight text-pearl-50">
              Beachfront hazard warning board
            </h3>
            <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-pearl-200/45">
              PAGASA · MDRRMO feed
            </span>
          </div>

          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {HAZARDS.map((hazard, index) => (
              <motion.li
                key={hazard.title}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.07 }}
                className={cn("rounded-2xl border p-4", hazard.tone)}
              >
                <hazard.icon className="size-4.5" aria-hidden />
                <p className="mt-2.5 text-[13px] font-semibold leading-snug">{hazard.title}</p>
                <p className="mt-1 text-[12px] leading-relaxed opacity-75">{hazard.detail}</p>
              </motion.li>
            ))}
          </ul>

          <div className="mt-5 border-t border-white/8 pt-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/45">
              Broadcast advisories in force
            </p>
            <ul className="mt-3 space-y-2.5">
              {criticals.map((b) => (
                <li
                  key={b.id}
                  className="flex items-start gap-3 rounded-2xl border border-white/8 bg-white/[0.02] p-3"
                >
                  <span
                    className={cn(
                      "mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl",
                      b.severity === "critical"
                        ? "bg-coral-500/15 text-coral-200"
                        : "bg-sand-400/12 text-sand-200",
                    )}
                  >
                    <AlertTriangle className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold text-pearl-50">
                      {b.title}
                    </span>
                    <span className="mt-0.5 block font-mono text-[10.5px] text-pearl-200/50">
                      {b.author} · {relativeTime(b.createdAt)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Zone coverage */}
        <section className="glass rounded-4xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-[15px] font-semibold tracking-tight text-pearl-50">
              Zone coverage
            </h3>
            <ConciergeBell className="size-4 text-sand-300" aria-hidden />
          </div>

          <ul className="mt-5 space-y-4">
            {zones.map((zone, index) => {
              const pct = Math.min(100, (zone.onDuty / Math.max(1, zone.capacity)) * 100);
              const under = zone.onDuty / Math.max(1, zone.capacity) < 0.5;
              return (
                <li key={zone.slug}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="flex items-center gap-2 truncate text-[13px] font-medium text-pearl-100">
                      <span aria-hidden>{ZONE_KIND_ICON[zone.kind]}</span>
                      {zone.name}
                    </span>
                    <span
                      className={cn(
                        "font-mono text-[11px]",
                        under ? "text-coral-200" : "text-seafoam-200",
                      )}
                    >
                      {zone.onDuty}/{zone.capacity}
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/8">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.9, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full"
                      style={{
                        background: under
                          ? "linear-gradient(90deg,#FF8A5B,#F4623A)"
                          : `linear-gradient(90deg,${zone.accent}55,${zone.accent})`,
                      }}
                    />
                  </div>
                  <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-pearl-200/40">
                    geofence {zone.radiusM} m · {round(pct, 0)}% staffed
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
