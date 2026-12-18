"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { ScrollTrigger, gsap, prefersReducedMotion } from "@/lib/gsap";

let lenisInstance: Lenis | null = null;

/** Access the global Lenis instance (for programmatic scrolls). */
export function getLenis(): Lenis | null {
  return lenisInstance;
}

export function scrollToSection(target: string | HTMLElement, offset = -84) {
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(target, { offset, duration: 1.4 });
    return;
  }
  const el =
    typeof target === "string" ? document.querySelector(target) : target;
  el?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/**
 * Lenis inertia scrolling, piped through the GSAP ticker so that every
 * ScrollTrigger animation stays frame-locked to the smoothed scroll position.
 */
export default function SmoothScroll() {
  const rafRef = useRef<((time: number) => void) | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const lenis = new Lenis({
      duration: 1.1,
      lerp: 0.09,
      wheelMultiplier: 1,
      touchMultiplier: 1.6,
      smoothWheel: true,
      syncTouch: false,
    });

    lenisInstance = lenis;
    document.documentElement.classList.add("lenis-active");

    lenis.on("scroll", ScrollTrigger.update);

    const raf = (time: number) => lenis.raf(time * 1000);
    rafRef.current = raf;
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);

    return () => {
      window.removeEventListener("load", refresh);
      if (rafRef.current) gsap.ticker.remove(rafRef.current);
      lenis.destroy();
      lenisInstance = null;
      document.documentElement.classList.remove("lenis-active");
    };
  }, []);

  return null;
}
