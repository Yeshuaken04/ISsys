"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const PATH_A =
  "M110 24 C158 24 196 60 196 110 C196 158 158 196 110 196 C62 196 24 158 24 110 C24 62 62 24 110 24 Z";
const PATH_B =
  "M110 28 C162 16 192 70 194 112 C196 158 150 200 108 194 C64 188 30 152 28 106 C26 64 62 40 110 28 Z";
const PATH_C =
  "M108 26 C166 32 194 68 190 116 C186 162 152 190 106 194 C60 198 32 152 34 104 C36 60 56 20 108 26 Z";

interface GeofenceRadarProps {
  radiusM: number;
  distanceM?: number;
  within?: boolean;
  scanning?: boolean;
  className?: string;
  label?: string;
}

/**
 * Animated SVG GPS geofence: a morphing boundary blob (GSAP MorphSVG),
 * a rotating radar sweep and pulse rings. Used on the worker PWA and the
 * landing-page punch-clock widget.
 */
export default function GeofenceRadar({
  radiusM,
  distanceM,
  within = true,
  scanning = true,
  className,
  label,
}: GeofenceRadarProps) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const ratio = Math.min(1, (distanceM ?? 0) / Math.max(1, radiusM));

  useEffect(() => {
    const path = pathRef.current;
    if (!path || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        repeat: -1,
        defaults: { duration: 5.2, ease: "sine.inOut" },
      });
      tl.to(path, { morphSVG: PATH_B })
        .to(path, { morphSVG: PATH_C })
        .to(path, { morphSVG: PATH_A });
    }, path);
    return () => ctx.revert();
  }, []);

  const accent = within ? "#00D4B2" : "#FF8A5B";

  return (
    <div className={cn("relative", className)}>
      <svg viewBox="0 0 220 220" className="size-full" role="img" aria-label={
        within
          ? `Inside the ${radiusM} metre geofence`
          : `Outside the ${radiusM} metre geofence`
      }>
        <defs>
          <radialGradient id="geofence-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
            <stop offset="70%" stopColor={accent} stopOpacity="0.06" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={accent} stopOpacity="0.55" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </linearGradient>
        </defs>

        <circle cx="110" cy="110" r="104" fill="url(#geofence-glow)" />

        {/* Geofence boundary (morphing) */}
        <path
          ref={pathRef}
          d={PATH_A}
          fill="none"
          stroke={accent}
          strokeOpacity="0.55"
          strokeWidth="1.6"
          strokeDasharray="6 7"
        />

        {/* Radar sweep */}
        {scanning ? (
          <g
            style={{
              transformOrigin: "110px 110px",
              animation: "spin 3.6s linear infinite",
            }}
          >
            <path d="M110 110 L200 88 L206 110 Z" fill="url(#sweep)" />
            <line x1="110" y1="110" x2="206" y2="110" stroke={accent} strokeOpacity="0.65" strokeWidth="1.2" />
          </g>
        ) : null}

        {/* Pulse rings */}
        {[0, 1].map((i) => (
          <circle
            key={i}
            cx="110"
            cy="110"
            r="30"
            fill="none"
            stroke={accent}
            strokeOpacity="0.4"
            strokeWidth="1"
            style={{
              transformOrigin: "110px 110px",
              animation: `pulse-ring 2.8s ease-out ${i * 1.4}s infinite`,
            }}
          />
        ))}

        {/* Measured distance vector */}
        <g>
          <line
            x1="110"
            y1="110"
            x2={110 + 88 * ratio * 0.72}
            y2={110 - 88 * ratio * 0.72}
            stroke={accent}
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="4 5"
          />
          <circle cx={110 + 88 * ratio * 0.72} cy={110 - 88 * ratio * 0.72} r="5.5" fill={accent} />
          <circle
            cx={110 + 88 * ratio * 0.72}
            cy={110 - 88 * ratio * 0.72}
            r="11"
            fill="none"
            stroke={accent}
            strokeOpacity="0.5"
          />
        </g>

        {/* Kiosk core */}
        <circle cx="110" cy="110" r="9" fill="#E8C172" />
        <circle cx="110" cy="110" r="15" fill="none" stroke="#E8C172" strokeOpacity="0.5" strokeWidth="1" />
      </svg>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between px-2 pb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-pearl-200/60">
        <span>{label ?? `Geofence · ${radiusM} m`}</span>
        <span className={within ? "text-seafoam-300" : "text-coral-300"}>
          {within ? "In bounds" : "Out of bounds"}
        </span>
      </div>
    </div>
  );
}
