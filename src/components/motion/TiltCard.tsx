"use client";

import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { cn } from "@/lib/utils";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  /** Max rotation in degrees. */
  max?: number;
  glare?: boolean;
  lift?: number;
}

/**
 * 3D tilt card. Rotation runs on Framer Motion springs so the card settles
 * with real spring physics instead of a fixed-duration transition.
 */
export default function TiltCard({
  children,
  className,
  max = 11,
  glare = true,
  lift = 16,
}: TiltCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const rotateX = useSpring(0, { stiffness: 240, damping: 20, mass: 0.5 });
  const rotateY = useSpring(0, { stiffness: 240, damping: 20, mass: 0.5 });
  const z = useSpring(0, { stiffness: 260, damping: 24, mass: 0.6 });
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const glareBg = useMotionTemplate`radial-gradient(420px circle at ${gx}% ${gy}%, rgba(255,255,255,0.16), rgba(0,212,178,0.08) 35%, transparent 68%)`;

  const onMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    rotateY.set((px - 0.5) * max * 2);
    rotateX.set(-(py - 0.5) * max * 2);
    z.set(lift);
    gx.set(px * 100);
    gy.set(py * 100);
  };

  const onLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    z.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ rotateX, rotateY, z, transformPerspective: 1100 }}
      whileFocus={{ scale: 1.01 }}
      data-cursor="pointer"
      className={cn(
        "glass relative isolate overflow-hidden rounded-3xl will-change-transform",
        className,
      )}
    >
      {children}
      {glare ? (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: glareBg }}
        />
      ) : null}
    </motion.div>
  );
}
