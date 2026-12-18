"use client";

import TiltCard from "@/components/motion/TiltCard";
import { SplitReveal, ScrollReveal } from "@/components/motion/Reveal";
import { ShieldCheck, Scale, Radio, BadgeCheck, Fingerprint, Gauge } from "lucide-react";

const MODULES = [
  {
    icon: Fingerprint,
    title: "Geofenced Attendance",
    body: "PIN, QR badge, RFID or biometric punches are validated against the GPS radius of the worker's zone. Works fully offline when the satellite uplink drops.",
    metric: "4 punch methods · 130–180 m zones",
    accent: "#00D4B2",
  },
  {
    icon: Scale,
    title: "Fairness Index",
    body: "Every roster is scored on hour spread, weekend rotation equity and overtime concentration, so favouritism becomes mathematically visible.",
    metric: "Weekly audited score",
    accent: "#E8C172",
  },
  {
    icon: Radio,
    title: "Emergency Broadcast",
    body: "Storm-surge and high-tide advisories fan out to every on-shift device, with read receipts so no one works a beachfront shift uninformed.",
    metric: "MDRRMO-linked alerts",
    accent: "#FF8A5B",
  },
  {
    icon: BadgeCheck,
    title: "Skill Matching",
    body: "Certifications such as Red Cross water rescue, TESDA cookery and HACCP are matched to shift requirements before anyone is assigned.",
    metric: "Verified credential vault",
    accent: "#7FB8FF",
  },
];

const SYSTEM_CARDS = [
  {
    icon: ShieldCheck,
    title: "Audit trail built for DOLE inspections",
    body: "Immutable punch ledger with device, method and GPS evidence for every entry.",
  },
  {
    icon: Gauge,
    title: "Live guest-to-staff pacing",
    body: "Surge-hour forecasting tells shift leads when to call a second housekeeping wave.",
  },
];

export default function ModulesGrid() {
  return (
    <section id="platform" className="relative mx-auto w-full max-w-7xl px-5 py-24 sm:px-8 sm:py-32">
      <div className="max-w-3xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-seafoam-300/80">
          The IS SYSTEM platform
        </p>
        <h2 className="mt-3 font-display text-[clamp(2rem,4.6vw,3.25rem)] font-bold leading-[1.02] tracking-[-0.03em] text-pearl-50">
          <SplitReveal as="span" text="Four modules that turn manual" mode="words" />
          <br />
          <SplitReveal as="span" text="resort work into fair work." mode="words" delay={0.1} className="text-gradient" />
        </h2>
        <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-pearl-200/72">
          Each module is independent — a ten-room inn can run attendance alone,
          while a cooperative cluster layers the fairness engine across five
          properties and one shared payroll.
        </p>
      </div>

      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {MODULES.map((mod, index) => (
          <ScrollReveal key={mod.title} delay={index * 0.06} y={42}>
            <TiltCard className="group h-full p-5 sm:p-6">
              <div
                className="pointer-events-none absolute -left-10 -top-12 size-36 rounded-full blur-3xl"
                style={{ background: `${mod.accent}22` }}
                aria-hidden
              />
              <span className="relative grid size-11 place-items-center rounded-2xl border border-white/10 bg-white/5">
                <mod.icon className="size-5" style={{ color: mod.accent }} aria-hidden />
              </span>
              <h3 className="relative mt-5 font-display text-[17px] font-semibold tracking-tight text-pearl-50">
                {mod.title}
              </h3>
              <p className="relative mt-2.5 text-[13px] leading-relaxed text-pearl-200/68">
                {mod.body}
              </p>
              <p
                className="relative mt-5 border-t border-white/8 pt-3 font-mono text-[10.5px] uppercase tracking-[0.12em]"
                style={{ color: mod.accent }}
              >
                {mod.metric}
              </p>
            </TiltCard>
          </ScrollReveal>
        ))}
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        {SYSTEM_CARDS.map((card, index) => (
          <ScrollReveal key={card.title} delay={0.1 + index * 0.08} y={38}>
            <TiltCard className="group flex h-full items-start gap-4 p-5 sm:p-6" max={7}>
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-seafoam-400/25 bg-seafoam-500/10 text-seafoam-200">
                <card.icon className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="font-display text-[15.5px] font-semibold tracking-tight text-pearl-50">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-pearl-200/68">
                  {card.body}
                </p>
              </div>
            </TiltCard>
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}
