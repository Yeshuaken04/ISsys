"use client";

import { useEffect, useRef, useState } from "react";
import { DURATION, gsap, prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Hand-drawn slightly wobbly tide line divider (used across sections, charts, headers). */
export function TideDivider({
  className,
  stroke = "currentColor",
  drawOnScroll = false,
  opacity = 0.28,
}: {
  className?: string;
  stroke?: string;
  drawOnScroll?: boolean;
  opacity?: number;
}) {
  const pathRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    const path = pathRef.current;
    if (!path || !drawOnScroll || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        path,
        { drawSVG: "0%" },
        {
          drawSVG: "100%",
          duration: DURATION.editorial,
          ease: "tide-out",
          scrollTrigger: {
            trigger: path,
            start: "top 92%",
            once: true,
          },
        },
      );
    }, path);
    return () => ctx.revert();
  }, [drawOnScroll]);

  return (
    <svg
      viewBox="0 0 1200 18"
      preserveAspectRatio="none"
      className={cn("block h-[14px] w-full", className)}
      aria-hidden
    >
      <path
        ref={pathRef}
        d="M0,10 C92,3 170,15 268,9 C362,3 444,14 548,8 C652,2 746,15 848,9 C948,3 1052,14 1200,8"
        fill="none"
        stroke={stroke}
        strokeOpacity={opacity}
        strokeWidth="1.4"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Fixed top scroll-linked Tide Line progress bar. */
export function TideScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const doc = document.documentElement;
      const total = Math.max(1, doc.scrollHeight - window.innerHeight);
      setProgress(Math.min(1, Math.max(0, window.scrollY / total)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[170] h-[4px] overflow-hidden"
    >
      <div
        className="h-full origin-left transition-transform duration-120 ease-tide-out"
        style={{
          transform: `scaleX(${progress})`,
          background:
            "linear-gradient(90deg, #1F7A8C 0%, #7FC8B5 62%, #FF6B4A 100%)",
        }}
      />
    </div>
  );
}

/** Small wobbly tide underline used as sidebar active mark or input underline. */
export function TideMark({
  className,
  color = "#FF6B4A",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 8"
      className={cn("h-2 w-12", className)}
      aria-hidden
    >
      <path
        d="M2,5 C14,1 24,7 36,4 C46,1 55,6 62,3"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Scrambling live counter (Signature Moment #1 detail: "1,287"). */
export function ScrambleNumber({
  target,
  className,
  prefix = "",
  suffix = "",
}: {
  target: number;
  className?: string;
  prefix?: string;
  suffix?: string;
}) {
  const [display, setDisplay] = useState(() => target.toLocaleString("en-PH"));

  useEffect(() => {
    if (prefersReducedMotion()) {
      setDisplay(target.toLocaleString("en-PH"));
      return;
    }
    const finalStr = target.toLocaleString("en-PH");
    let frame = 0;
    const totalFrames = 26;
    const id = window.setInterval(() => {
      frame += 1;
      const ratio = frame / totalFrames;
      if (ratio >= 1) {
        setDisplay(finalStr);
        window.clearInterval(id);
        return;
      }
      const locked = Math.floor(ratio * finalStr.length);
      const next = finalStr
        .split("")
        .map((ch, idx) => {
          if (ch === "," || ch === "." || idx < locked) return ch;
          return String((frame * 7 + idx * 3) % 10);
        })
        .join("");
      setDisplay(next);
    }, 34);
    return () => window.clearInterval(id);
  }, [target]);

  return (
    <span className={cn("font-mono tabular-nums", className)}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}
