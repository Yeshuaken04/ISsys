"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger, gsap, prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

const DEPTH_STAGES = [
  {
    depth: "0.0 m · SKY & HEADLAND",
    tag: "Before IS SYSTEM",
    heading: "Manual clipboards sink local livelihoods.",
    body: "Across coastal resorts, paper attendance sheets blur in sea spray. Missed shifts go unnoticed until guests wait at the lagoon, overtime goes unpaid, and the same three workers absorb every holiday rush.",
    metric: "38.4%",
    metricLabel: "of resort overtime went unrecorded on paper logs",
  },
  {
    depth: "−4.5 m · THE SHORE LINE",
    tag: "At the Tide Line",
    heading: "Every shift verified within 150 metres of the cove.",
    body: "AVEN's geofenced attendance honors a clear 10-minute grace window, flags absences at 60 minutes, tracks 60-minute meal breaks, and routes every correction request through Ate Liza with a readable reason.",
    metric: "150 m",
    metricLabel: "cove geofence across Beach, Pool, Kitchen, Rooms, Boats & Gate",
  },
  {
    depth: "−18.0 m · DEEP TIDE",
    tag: "Sustainable Barangay Growth",
    heading: "Predictable hours build steady households in Brgy. Look.",
    body: "When workload is balanced by a weighted Fairness Index (hours, weekends, holidays, night shifts), local fisherfolk and TESDA graduates keep year-round income—and guests feel the warmth of rested crews.",
    metric: "94.3%",
    metricLabel: "punctuality & zero payroll disputes since rollout",
  },
];

const BUBBLES = [
  { left: "12%", size: 8, delay: "0s", dur: "6.4s" },
  { left: "26%", size: 12, delay: "1.4s", dur: "7.8s" },
  { left: "48%", size: 7, delay: "0.7s", dur: "5.9s" },
  { left: "71%", size: 11, delay: "2.1s", dur: "7.2s" },
  { left: "86%", size: 9, delay: "1.1s", dur: "6.6s" },
];

/**
 * Signature Moment #2 — THE DIVE
 * Scroll transitions the color grade from sunlit Sand -> Lagoon -> Deep Tide
 * while depth marginalia updates and bubbles rise in the deep zone.
 */
export default function TheDiveSection() {
  const containerRef = useRef<HTMLElement | null>(null);
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: "top center",
        end: "bottom center",
        onUpdate: (self) => {
          const idx = self.progress < 0.34 ? 0 : self.progress < 0.68 ? 1 : 2;
          setStageIndex(idx);
        },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  const paletteClass =
    stageIndex === 0
      ? "bg-[#EFE3CC] text-[#0A1A22]"
      : stageIndex === 1
        ? "bg-[#1F7A8C] text-[#F8F5EE]"
        : "bg-[#0B2A3A] text-[#F8F5EE]";

  return (
    <section
      ref={containerRef}
      id="the-dive"
      className={cn(
        "relative overflow-hidden py-24 transition-colors duration-900 ease-tide-out sm:py-32",
        paletteClass,
      )}
    >
      {/* Rising bubbles in deep tide */}
      {stageIndex === 2 ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          {BUBBLES.map((b, i) => (
            <span
              key={i}
              className="absolute bottom-0 rounded-full border border-[#7FC8B5]/45 bg-[#7FC8B5]/10"
              style={{
                left: b.left,
                width: b.size,
                height: b.size,
                animation: `bubble-rise ${b.dur} ease-in ${b.delay} infinite`,
              }}
            />
          ))}
        </div>
      ) : null}

      <div className="relative mx-auto grid w-full max-w-[1380px] grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12">
        {/* Sticky depth gauge marginalia */}
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] opacity-75">
              (02) The Dive · Sky → Shore → Deep Tide
            </p>
            <h2 className="mt-4 font-display text-[clamp(2rem,4vw,3.1rem)] font-semibold leading-[1.02]">
              Why coastal work needs an{" "}
              <em className="italic font-normal">honest</em> tide line.
            </h2>

            {/* Vertical depth ruler */}
            <div className="mt-8 flex flex-col gap-3 border-l border-current/25 pl-4">
              {DEPTH_STAGES.map((s, idx) => (
                <button
                  key={s.depth}
                  type="button"
                  onClick={() => setStageIndex(idx)}
                  className={cn(
                    "text-left font-mono text-[11px] uppercase tracking-[0.14em] transition-opacity duration-240",
                    stageIndex === idx ? "font-bold opacity-100" : "opacity-45 hover:opacity-80",
                  )}
                >
                  {stageIndex === idx ? "▸ " : "  "}
                  {s.depth}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right 8 columns: 3 asymmetric narrative plates */}
        <div className="flex flex-col gap-8 lg:col-span-8">
          {DEPTH_STAGES.map((stage, idx) => (
            <article
              key={stage.depth}
              className={cn(
                "rounded-[14px] border p-6 transition-all duration-480 sm:p-8",
                idx === 1 ? "lg:ml-10" : idx === 2 ? "lg:mr-8" : "",
                stageIndex === 0
                  ? "border-[#0B2A3A]/15 bg-[#F8F5EE] text-[#0A1A22]"
                  : "border-[#EFE3CC]/18 bg-[#0B2A3A]/35 text-[#F8F5EE]",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] uppercase tracking-[0.16em] opacity-75">
                <span>{stage.depth}</span>
                <span className="rounded-[2px] border border-current/25 px-2 py-0.5">
                  {stage.tag}
                </span>
              </div>
              <h3 className="mt-4 font-display text-[clamp(1.45rem,2.6vw,2.1rem)] font-semibold leading-tight">
                {stage.heading}
              </h3>
              <p className="mt-3 max-w-[58ch] text-[14.5px] leading-[1.68] opacity-85">
                {stage.body}
              </p>
              <div className="mt-6 flex items-baseline gap-3 border-t border-current/15 pt-4">
                <span className="editorial-numeral text-[34px] font-semibold text-[#FF6B4A]">
                  {stage.metric}
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.1em] opacity-75">
                  {stage.metricLabel}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
