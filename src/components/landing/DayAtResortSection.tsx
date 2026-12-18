"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { DAY_AT_RESORT } from "@/lib/seed-data";

/**
 * Signature Moment #3 — A DAY AT THE RESORT
 * Pinned horizontal editorial story from Madaling-araw (05:15) to Hatinggabi Watch (22:00),
 * paired with a DrawSVG sun arc drawn across the sky as the user scrolls.
 */
export default function DayAtResortSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const sunArcRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const arc = sunArcRef.current;
    if (!section || !track || prefersReducedMotion()) return;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth + 120);
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.9,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
      tl.to(track, { x: () => -distance(), ease: "none" }, 0);
      if (arc) {
        tl.fromTo(arc, { drawSVG: "0%" }, { drawSVG: "100%", ease: "none" }, 0);
      }
      return () => tl.scrollTrigger?.kill();
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="day-at-resort"
      className="relative overflow-hidden border-y border-[var(--hairline)] bg-[var(--bg)] py-20 lg:flex lg:h-[100svh] lg:flex-col lg:justify-center lg:py-0"
    >
      <div className="mx-auto w-full max-w-[1380px] px-5 sm:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#1F7A8C]">
              (03) A Day at Baybayin Cove
            </p>
            <h2 className="mt-2 font-display text-[clamp(2rem,4.2vw,3.15rem)] font-semibold leading-[1.02] text-[var(--fg-heading)]">
              From <em className="italic font-normal">Madaling-araw</em> to Hatinggabi Watch.
            </h2>
          </div>

          {/* DrawSVG Sun Arc tracking the shift day */}
          <div className="w-full max-w-[340px]">
            <svg viewBox="0 0 320 68" className="h-[54px] w-full" aria-hidden>
              <path
                d="M12,58 Q160,-18 308,58"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.18"
                strokeWidth="1.5"
                strokeDasharray="4 5"
              />
              <path
                ref={sunArcRef}
                d="M12,58 Q160,-18 308,58"
                fill="none"
                stroke="#FF6B4A"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx="12" cy="58" r="3.5" fill="#1F7A8C" />
              <circle cx="160" cy="20" r="4" fill="#FF6B4A" />
              <circle cx="308" cy="58" r="3.5" fill="#0B2A3A" />
            </svg>
            <div className="flex justify-between font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
              <span>05:15 Dawn</span>
              <span>12:00 Noon</span>
              <span>22:00 Watch</span>
            </div>
          </div>
        </div>
      </div>

      <div
        ref={trackRef}
        className="mt-10 flex w-full flex-col gap-5 px-5 sm:px-8 lg:mt-10 lg:w-max lg:flex-row lg:items-stretch lg:gap-6 lg:pr-28"
      >
        {DAY_AT_RESORT.map((stop, idx) => (
          <article
            key={stop.code}
            className="surface-paper group flex w-full shrink-0 flex-col overflow-hidden rounded-[14px] lg:w-[440px]"
          >
            <div className="relative aspect-[16/10] overflow-hidden">
              <img
                src={stop.image}
                alt={`${stop.worker}, ${stop.role} during ${stop.shift}`}
                loading="lazy"
                className="duotone-aven size-full object-cover"
              />
              <span
                className="tide-tag absolute left-3 top-3 text-[#0B2A3A]"
                style={{ transform: `rotate(${idx % 2 === 0 ? -1.5 : 1.5}deg)` }}
              >
                {stop.time} · {stop.shift}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-[20px] font-semibold text-[var(--fg-heading)]">
                    {stop.worker}
                  </h3>
                  <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                    ({stop.code})
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#1F7A8C]">
                  {stop.role}
                </p>
                <p className="mt-3 text-[13.5px] leading-[1.6] text-[var(--fg)]">
                  {stop.story}
                </p>
              </div>
              <p className="mt-4 border-t border-[var(--hairline)] pt-3 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#C73E20]">
                {stop.tag}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
