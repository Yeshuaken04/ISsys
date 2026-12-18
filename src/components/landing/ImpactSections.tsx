"use client";

import { useEffect, useRef } from "react";
import { Check, ShieldCheck, HandCoins, CalendarClock, ReceiptText } from "lucide-react";
import Counter from "@/components/motion/Counter";
import { Parallax, ScrollReveal, SplitReveal } from "@/components/motion/Reveal";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { zoneSeeds } from "@/lib/seed-data";
import { cn, ZONE_KIND_ICON } from "@/lib/utils";

const ZONE_STORIES: Record<string, { shift: string; wins: string[] }> = {
  frontdesk: {
    shift: "Arrival Pavilion · 06:00 → 22:00",
    wins: [
      "Two-block rotation replaces 12-hour double shifts",
      "Reservations and bell staff share weekend rest days evenly",
      "Guest-to-staff surge alert fires 90 minutes before check-in waves",
    ],
  },
  kitchen: {
    shift: "Tide & Table · 05:30 → 21:30",
    wins: [
      "Overtime premium auto-calculated after 8 h, never disputed",
      "Breakfast crew rotates weekly — no worker stuck on permanent openers",
      "HACCP certification tracked per worker, matched to banquet shifts",
    ],
  },
  lifeguard: {
    shift: "Coral Watch · 06:00 → 22:00",
    wins: [
      "Storm-surge broadcast reaches every tower in under four seconds",
      "Geofence keeps patrol zones binding: no lifeguard pulled two zones at once",
      "Red Cross renewal reminders issued before certification expiry",
    ],
  },
  housekeeping: {
    shift: "Villa Hub · 07:00 → 23:00",
    wins: [
      "Turndown blocks capped at 8 h with automatic rest-gap enforcement",
      "Tip-sharing ledger distributed by hours, not by who the lead knows",
      "Villa credits visible per attendant so workload is auditable",
    ],
  },
};

/** Horizontal, scroll-pinned resort zone tracker (desktop only pinning). */
export function ZoneTracker() {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track || prefersReducedMotion()) return;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth + 96);
      const tween = gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
      return () => tween.scrollTrigger?.kill();
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="zones"
      className="relative overflow-hidden border-y border-white/6 bg-[radial-gradient(90%_70%_at_20%_0%,rgba(0,212,178,0.12),transparent_60%)] py-20 lg:flex lg:h-[100svh] lg:items-center lg:py-0"
    >
      <div className="px-5 sm:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-seafoam-300/80">
              Zone shift tracker
            </p>
            <h2 className="mt-3 font-display text-[clamp(1.9rem,4vw,3rem)] font-bold leading-[1.04] tracking-[-0.03em] text-pearl-50">
              <SplitReveal as="span" text="Every zone, one honest map." mode="words" />
            </h2>
          </div>
          <p className="max-w-sm text-[13.5px] leading-relaxed text-pearl-200/65">
            Scroll to move across the property. Each card is a live geofence with
            its own roster rules, rest gaps and hazard advisories.
          </p>
        </div>
      </div>

      <div
        ref={trackRef}
        className="mt-10 flex w-full flex-col gap-5 px-5 sm:px-8 lg:mt-14 lg:w-max lg:flex-row lg:items-stretch lg:gap-6 lg:pr-24"
      >
        {zoneSeeds.map((zone, index) => {
          const story = ZONE_STORIES[zone.slug];
          return (
            <article
              key={zone.slug}
              className="glass relative flex w-full shrink-0 flex-col justify-between overflow-hidden rounded-4xl p-6 sm:p-7 lg:h-[58vh] lg:w-[min(72vw,520px)]"
            >
              <div
                className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full blur-3xl"
                style={{ background: `${zone.accent}24` }}
                aria-hidden
              />
              <div className="relative">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-pearl-200/50">
                    Zone {String(index + 1).padStart(2, "0")}
                  </span>
                  <span
                    className="rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em]"
                    style={{
                      borderColor: `${zone.accent}55`,
                      color: zone.accent,
                    }}
                  >
                    geofence {zone.radiusM} m
                  </span>
                </div>
                <div className="mt-5 flex items-start gap-3">
                  <span className="text-2xl" aria-hidden>
                    {ZONE_KIND_ICON[zone.kind]}
                  </span>
                  <div>
                    <h3 className="font-display text-[22px] font-bold leading-tight tracking-tight text-pearl-50 sm:text-[26px]">
                      {zone.name}
                    </h3>
                    <p className="mt-1 font-mono text-[11.5px] uppercase tracking-[0.1em] text-pearl-200/55">
                      {story.shift}
                    </p>
                  </div>
                </div>

                <ul className="mt-6 space-y-2.5">
                  {story.wins.map((win) => (
                    <li key={win} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-pearl-200/78">
                      <Check className="mt-0.5 size-4 shrink-0" style={{ color: zone.accent }} aria-hidden />
                      {win}
                    </li>
                  ))}
                </ul>
              </div>

              <footer className="relative mt-6 flex items-center justify-between border-t border-white/8 pt-4">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-pearl-200/50">
                  Capacity {zone.capacity} workers
                </span>
                <span className="font-display text-lg font-bold tabular-nums" style={{ color: zone.accent }}>
                  <Counter to={zone.capacity - (index % 3) * 2} duration={1.6} />
                  <span className="ml-1 text-[11px] font-medium text-pearl-200/50">rostered</span>
                </span>
              </footer>
            </article>
          );
        })}
      </div>
    </section>
  );
}

const RIGHTS = [
  {
    icon: CalendarClock,
    title: "Eight-hour day, paid overtime",
    body: "IS SYSTEM closes a shift at 8 hours and starts an overtime ledger automatically. The 25% premium is computed from the worker's own hourly rate, not a zone average.",
  },
  {
    icon: ShieldCheck,
    title: "Eleven-hour rest gap",
    body: "A roster that leaves less than eleven hours between shifts raises a conflict before it is published. Leads cannot quietly schedule around it.",
  },
  {
    icon: HandCoins,
    title: "Tips shared by hours worked",
    body: "The tip ledger splits service charges by verified hours, with every worker able to open their own statement on the PWA.",
  },
  {
    icon: ReceiptText,
    title: "Payslip you can audit",
    body: "Every peso traces back to a timestamped punch with method, zone and GPS evidence attached — exportable for any labour inspection.",
  },
];

/** Sticky-card stacking for labour rights and benefits. */
export function FairnessStack() {
  const stackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = stackRef.current;
    if (!root || prefersReducedMotion()) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-stack-card]"));
    const ctx = gsap.context(() => {
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        if (!next) return;
        gsap.to(card, {
          scale: 0.955,
          yPercent: -1.4,
          opacity: 0.72,
          ease: "none",
          scrollTrigger: {
            trigger: next,
            start: "top bottom",
            end: "top top+=140",
            scrub: 0.6,
          },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="fairness" className="relative mx-auto w-full max-w-6xl px-5 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-2xl text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-sand-300/85">
          Fairness engine
        </p>
        <h2 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-bold leading-[1.04] tracking-[-0.03em] text-pearl-50">
          <SplitReveal as="span" text="Labour rights, written into the" mode="words" />{" "}
          <SplitReveal as="span" text="code." mode="chars" delay={0.15} className="text-gradient-sand" />
        </h2>
        <p className="mt-5 text-[15px] leading-relaxed text-pearl-200/70">
          These are not policy PDFs. They are rules the scheduler physically
          cannot break, checked before a roster ever reaches a worker&apos;s phone.
        </p>
      </div>

      <div ref={stackRef} className="relative mt-16 space-y-5">
        {RIGHTS.map((right, index) => (
          <div
            key={right.title}
            data-stack-card
            className="glass sticky origin-top rounded-4xl p-6 sm:p-8"
            style={{ top: `${88 + index * 16}px`, zIndex: index + 1 }}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-sand-400/25 bg-sand-400/10 text-sand-300">
                <right.icon className="size-5" aria-hidden />
              </span>
              <div className="flex-1">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-[11px] text-pearl-200/40">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-display text-[19px] font-semibold tracking-tight text-pearl-50 sm:text-[22px]">
                    {right.title}
                  </h3>
                </div>
                <p className="mt-2.5 max-w-3xl text-[14px] leading-relaxed text-pearl-200/72">
                  {right.body}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const MILESTONES = [
  {
    year: "Step 01",
    title: "Paper logbooks and verbal promises",
    body: "Hours were negotiated each morning. Overtime existed only if a lead remembered it, and weekend rest days went to whoever the lead favoured.",
    stat: { value: 38, suffix: "%", label: "unrecorded overtime" },
  },
  {
    year: "Step 02",
    title: "Digital IDs issued to community hires",
    body: "Every worker received a QR badge and a four-digit PIN. Onboarding a new hire now takes eleven minutes instead of a week of paperwork.",
    stat: { value: 24, suffix: "", label: "workers onboarded" },
  },
  {
    year: "Step 03",
    title: "Geofenced attendance goes live",
    body: "Punches validated against each zone's GPS radius, with offline sync for the beachfront towers where the signal dies at high tide.",
    stat: { value: 98, suffix: "%", label: "punches verified in-zone" },
  },
  {
    year: "Step 04",
    title: "Fair Shift Optimizer rebalances the roster",
    body: "Workload spread across each zone's team converged. Overtime concentration dropped and weekend rotation became auditable.",
    stat: { value: 86, suffix: "/100", label: "fairness index" },
  },
  {
    year: "Step 05",
    title: "Cooperative income secured",
    body: "Paid hours are reconciled weekly, so community income flows into barangay households on a predictable cadence instead of at the whim of the season.",
    stat: { value: 2400000, prefix: "₱", label: "income secured this season" },
  },
];

/** Scrub-bound milestone timeline of community economic development impact. */
export function ImpactTimeline() {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const lineRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const line = lineRef.current;
    if (!section || !line || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        line,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          transformOrigin: "top center",
          scrollTrigger: {
            trigger: section,
            start: "top 68%",
            end: "bottom 78%",
            scrub: 0.5,
          },
        },
      );
    }, section);
    return () => ctx.revert();
  }, []);

  return (
    <section id="impact" className="relative overflow-hidden py-24 sm:py-32">
      <Parallax className="pointer-events-none absolute inset-0" strength={9} scale={1.14}>
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: "url(/images/coast-3.jpg)",
            backgroundSize: "cover",
            backgroundPosition: "center",
            maskImage:
              "linear-gradient(to bottom, transparent, #000 30%, #000 70%, transparent)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent, #000 30%, #000 70%, transparent)",
          }}
          aria-hidden
        />
      </Parallax>
      <div className="pointer-events-none absolute inset-0 bg-ocean-950/70" aria-hidden />

      <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-seafoam-300/80">
            Community impact
          </p>
          <h2 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-bold leading-[1.04] tracking-[-0.03em] text-pearl-50">
            <SplitReveal as="span" text="From unrecorded overtime to" mode="words" />{" "}
            <SplitReveal as="span" text="secured income." mode="words" delay={0.1} className="text-gradient" />
          </h2>
        </div>

        <div ref={sectionRef} className="relative mt-16 pl-10 sm:pl-16">
          <div className="absolute left-[15px] top-2 h-full w-px bg-white/10 sm:left-[31px]" aria-hidden>
            <div
              ref={lineRef}
              className="h-full w-px origin-top bg-gradient-to-b from-seafoam-400 via-seafoam-500/70 to-sand-400"
            />
          </div>

          <ol className="space-y-12">
            {MILESTONES.map((milestone, index) => (
              <li key={milestone.year} className="relative">
                <span
                  className={cn(
                    "absolute -left-10 top-1.5 grid size-7 place-items-center rounded-full border text-[10px] font-bold sm:-left-16",
                    index === MILESTONES.length - 1
                      ? "border-sand-400/60 bg-sand-400/15 text-sand-200"
                      : "border-seafoam-400/45 bg-ocean-900 text-seafoam-200",
                  )}
                  aria-hidden
                >
                  {index + 1}
                </span>

                <ScrollReveal y={30} delay={0.04}>
                  <div className="glass rounded-3xl p-5 sm:p-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <h3 className="font-display text-[18px] font-semibold tracking-tight text-pearl-50 sm:text-[21px]">
                        {milestone.title}
                      </h3>
                      <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-pearl-200/45">
                        {milestone.year}
                      </span>
                    </div>
                    <p className="mt-2.5 max-w-2xl text-[13.5px] leading-relaxed text-pearl-200/70">
                      {milestone.body}
                    </p>
                    <p className="mt-4 flex items-baseline gap-2">
                      <span className="font-display text-2xl font-bold tracking-tight text-seafoam-200 sm:text-3xl">
                        <Counter
                          to={milestone.stat.value}
                          prefix={milestone.stat.prefix ?? ""}
                          suffix={milestone.stat.suffix ?? ""}
                          duration={2.4}
                        />
                      </span>
                      <span className="text-[12px] text-pearl-200/55">
                        {milestone.stat.label}
                      </span>
                    </p>
                  </div>
                </ScrollReveal>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

const BAND = [
  { value: 1240000, suffix: "+", label: "Work hours tracked", note: "across 12 coastal properties" },
  { value: 86, suffix: "/100", label: "Fairness rating", note: "audited weekly, never below 80" },
  { value: 2400000, prefix: "₱", label: "Community income secured", note: "reconciled every payout cycle" },
  { value: 0, suffix: "", label: "Unpaid overtime disputes", note: "since the attendance went digital" },
];

/** Animated rolling counter band. */
export function StatsBand() {
  return (
    <section className="relative border-y border-white/6 bg-ocean-950/60">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-px overflow-hidden px-5 sm:px-8 lg:grid-cols-4">
        {BAND.map((item, index) => (
          <ScrollReveal
            key={item.label}
            delay={index * 0.06}
            y={26}
            className="border-white/6 px-2 py-8 lg:border-l lg:first:border-l-0"
          >
            <p className="font-display text-[clamp(1.7rem,3.4vw,2.6rem)] font-bold leading-none tracking-tight text-pearl-50">
              <Counter
                to={item.value}
                prefix={item.prefix ?? ""}
                suffix={item.suffix ?? ""}
                duration={2.6}
              />
            </p>
            <p className="mt-3 text-[13px] font-semibold text-seafoam-200/90">{item.label}</p>
            <p className="mt-1 text-[11.5px] leading-snug text-pearl-200/55">{item.note}</p>
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}
