"use client";

import { createElement, useEffect, useRef, type ElementType, type ReactNode } from "react";
import { ScrollTrigger, SplitText, gsap, prefersReducedMotion } from "@/lib/gsap";

type SplitMode = "chars" | "words" | "lines";

interface SplitRevealProps {
  text: string;
  as?: ElementType;
  className?: string;
  mode?: SplitMode;
  delay?: number;
  stagger?: number;
  start?: string;
  /** Keep the text readable for screen readers while animating fragments. */
  ariaLabel?: string;
}

/**
 * GSAP SplitText character / word / line stagger reveal bound to ScrollTrigger.
 * Falls back to static text when the user prefers reduced motion.
 */
export function SplitReveal({
  text,
  as = "span",
  className,
  mode = "words",
  delay = 0,
  stagger,
  start = "top 88%",
  ariaLabel,
}: SplitRevealProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let split: SplitText | null = null;
    const ctx = gsap.context(() => {
      split = new SplitText(el, {
        type: mode === "chars" ? "chars" : mode === "words" ? "words" : "lines",
        linesClass: "split-line",
      });
      const targets =
        mode === "chars" ? split.chars : mode === "words" ? split.words : split.lines;
      gsap.set(targets, { willChange: "transform, opacity" });
      gsap.fromTo(
        targets,
        { yPercent: 118, opacity: 0, rotate: mode === "chars" ? 4 : 0 },
        {
          yPercent: 0,
          opacity: 1,
          rotate: 0,
          duration: 0.95,
          ease: "expo.out",
          stagger: stagger ?? (mode === "chars" ? 0.016 : 0.055),
          delay,
          scrollTrigger: { trigger: el, start, once: true },
          onComplete: () => gsap.set(targets, { willChange: "auto" }),
        },
      );
    }, el);

    return () => {
      ctx.revert();
      split?.revert();
    };
  }, [text, mode, delay, stagger, start]);

  return createElement(
    as,
    {
      ref,
      className,
      "aria-label": ariaLabel,
    },
    text,
  );
}

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  y?: number;
  delay?: number;
  stagger?: number;
  /** CSS selector for children that should stagger individually. */
  selector?: string;
  start?: string;
  scale?: number;
}

/** Generic scrub-free reveal (fade + rise) for any block or nested group. */
export function ScrollReveal({
  children,
  className,
  y = 34,
  delay = 0,
  stagger = 0.08,
  selector,
  start = "top 90%",
  scale,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const targets: Element[] = selector
        ? Array.from(el.querySelectorAll(selector))
        : [el];
      if (!targets.length) return;
      gsap.fromTo(
        targets,
        { y, opacity: 0, scale: scale ?? 1 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 1,
          delay,
          ease: "expo.out",
          stagger,
          scrollTrigger: { trigger: el, start, once: true },
        },
      );
    }, el);
    return () => ctx.revert();
  }, [y, delay, stagger, selector, start, scale]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

interface ParallaxProps {
  children: ReactNode;
  className?: string;
  /** Positive values drift slower than scroll (background depth). */
  strength?: number;
  scale?: number;
}

/** Parallax image / panel depth layer, scrubbed by ScrollTrigger. */
export function Parallax({ children, className, strength = 14, scale = 1.08 }: ParallaxProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { yPercent: strength, scale },
        {
          yPercent: -strength,
          scale,
          ease: "none",
          scrollTrigger: {
            trigger: el.parentElement ?? el,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        },
      );
    }, el);
    return () => ctx.revert();
  }, [strength, scale]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/** Re-measure every ScrollTrigger after images / fonts settle. */
export function useRefreshScroll() {
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    const t = window.setTimeout(refresh, 350);
    document.fonts?.ready.then(refresh).catch(() => {});
    return () => window.clearTimeout(t);
  }, []);
}
