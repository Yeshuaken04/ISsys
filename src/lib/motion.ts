"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flip } from "gsap/Flip";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { SplitText } from "gsap/SplitText";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { CustomEase } from "gsap/CustomEase";

/**
 * Canonical IS SYSTEM Motion Token System ("The Tide Line")
 * Strict duration scale: 120 / 240 / 480 / 900 / 1400 ms.
 * No ad-hoc duration or easing values anywhere in the app.
 */
export const DURATION_MS = {
  instant: 120,
  ui: 240,
  narrative: 480,
  editorial: 900,
  cinematic: 1400,
} as const;

export const DURATION = {
  instant: 0.12,
  ui: 0.24,
  narrative: 0.48,
  editorial: 0.9,
  cinematic: 1.4,
} as const;

export const TIDE_EASE_BEZIER = {
  tideIn: [0.32, 0.08, 0.24, 1] as const,
  tideOut: [0.16, 1, 0.3, 1] as const,
  swell: [0.34, 1.45, 0.64, 1] as const,
  snap: [0.2, 0.9, 0.3, 1] as const,
};

let registered = false;

export function registerMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (registered) return true;
  try {
    gsap.registerPlugin(
      ScrollTrigger,
      Flip,
      Draggable,
      InertiaPlugin,
      SplitText,
      MorphSVGPlugin,
      DrawSVGPlugin,
      MotionPathPlugin,
      CustomEase,
    );
    CustomEase.create("tide-in", "M0,0 C0.32,0.08 0.24,1 1,1");
    CustomEase.create("tide-out", "M0,0 C0.16,1 0.3,1 1,1");
    CustomEase.create("swell", "M0,0 C0.34,1.38 0.64,1 1,1");
    CustomEase.create("snap", "M0,0 C0.2,0.9 0.3,1 1,1");
    registered = true;
  } catch (error) {
    console.warn("[aven-crems] GSAP motion registration fallback", error);
  }
  return registered;
}

registerMotion();

export const MOTION_EASE = {
  tideIn: "tide-in",
  tideOut: "tide-out",
  swell: "swell",
  snap: "snap",
} as const;

export const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export {
  gsap,
  ScrollTrigger,
  Flip,
  Draggable,
  InertiaPlugin,
  SplitText,
  MorphSVGPlugin,
  DrawSVGPlugin,
  MotionPathPlugin,
  CustomEase,
};
