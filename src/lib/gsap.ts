"use client";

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
  DURATION,
  DURATION_MS,
  MOTION_EASE,
  TIDE_EASE_BEZIER,
  prefersReducedMotion,
  registerMotion as registerGsap,
} from "./motion";

export const EASE = {
  coast: "tide-out",
  liquid: "tide-out",
  drift: "tide-in",
  snap: "swell",
  soft: "tide-in",
} as const;
