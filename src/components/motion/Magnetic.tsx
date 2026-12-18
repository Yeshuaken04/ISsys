"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type Variant = "primary" | "sand" | "ghost";
type Size = "sm" | "md" | "lg";

export interface MagneticButtonProps {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: Variant;
  size?: Size;
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  full?: boolean;
  ariaLabel?: string;
  cursor?: "pointer" | "compass" | "drag";
}

const VARIANT: Record<Variant, string> = {
  primary:
    "bg-seafoam-500 text-ocean-950 hover:bg-seafoam-400 shadow-[0_18px_45px_-18px_rgba(0,212,178,0.85)]",
  sand: "bg-sand-400 text-ocean-950 hover:bg-sand-300 shadow-[0_18px_45px_-18px_rgba(232,193,114,0.85)]",
  ghost:
    "glass text-pearl-50 hover:border-seafoam-400/60 hover:text-seafoam-100",
};

const SIZE: Record<Size, string> = {
  sm: "h-9 px-4 text-[12.5px]",
  md: "h-11 px-5 text-[13.5px]",
  lg: "h-14 px-7 text-[15px]",
};

interface Ripple {
  x: number;
  y: number;
  born: number;
  max: number;
}

/**
 * Magnetic hover CTA with a ripple-wave canvas: pointer movement pulls the
 * label toward the cursor, clicks spawn expanding seafoam wave rings, and the
 * loading state morphs the label into a buoy spinner.
 */
export default function MagneticButton({
  children,
  href,
  onClick,
  variant = "primary",
  size = "md",
  className,
  type = "button",
  disabled = false,
  loading = false,
  icon,
  full = false,
  ariaLabel,
  cursor = "pointer",
}: MagneticButtonProps) {
  const rootRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLSpanElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ripples = useRef<Ripple[]>([]);
  const frame = useRef<number>(0);
  const [rippleActive, setRippleActive] = useState(false);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const now = performance.now();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ripples.current = ripples.current.filter((r) => now - r.born < 900);

    for (const r of ripples.current) {
      const t = (now - r.born) / 900;
      const radius = r.max * (0.08 + t * 0.95);
      const alpha = (1 - t) * 0.55;
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0, 212, 178, ${alpha})`;
      ctx.lineWidth = 2 * (1 - t) + 0.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(r.x, r.y, radius * 0.62, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.55})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    if (ripples.current.length > 0) {
      frame.current = requestAnimationFrame(draw);
    } else {
      setRippleActive(false);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const spawnRipple = (event: ReactPointerEvent<HTMLElement>) => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root || prefersReducedMotion()) return;
    const rect = root.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(rect.width * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    ripples.current.push({
      x,
      y,
      born: performance.now(),
      max: Math.hypot(canvas.width, canvas.height) * 0.7,
    });
    if (!rippleActive) {
      setRippleActive(true);
      frame.current = requestAnimationFrame(draw);
    }
  };

  const handleMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (prefersReducedMotion()) return;
    const root = rootRef.current;
    const inner = innerRef.current;
    if (!root || !inner) return;
    const rect = root.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    gsap.to(inner, {
      x: dx * 0.2,
      y: dy * 0.32,
      duration: 0.45,
      ease: "power3.out",
      overwrite: "auto",
    });
  };

  const handleLeave = () => {
    const inner = innerRef.current;
    if (!inner) return;
    gsap.to(inner, {
      x: 0,
      y: 0,
      duration: 0.85,
      ease: "elastic.out(1, 0.42)",
      overwrite: "auto",
    });
  };

  const classes = cn(
    "group relative isolate inline-flex select-none items-center justify-center gap-2 overflow-hidden rounded-full font-semibold tracking-tight transition-colors duration-300 ease-coast disabled:cursor-not-allowed disabled:opacity-55",
    VARIANT[variant],
    SIZE[size],
    full && "w-full",
    className,
  );

  const inner = (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-coast group-hover:translate-x-full"
      />
      <span
        ref={innerRef}
        className="relative z-10 inline-flex items-center gap-2 whitespace-nowrap"
      >
        {loading ? (
          <svg viewBox="0 0 24 24" className="size-4 animate-spin-slow" aria-hidden>
            <circle
              cx="12"
              cy="12"
              r="9"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.25"
              strokeWidth="2.5"
            />
            <path
              d="M12 3a9 9 0 0 1 9 9"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          icon
        )}
        {children}
      </span>
    </>
  );

  const shared = {
    className: classes,
    onPointerMove: handleMove,
    onPointerLeave: handleLeave,
    onPointerDown: spawnRipple,
    "data-cursor": cursor,
    "data-magnetic": "true",
    "aria-label": ariaLabel,
    "aria-busy": loading || undefined,
  };

  if (href) {
    return (
      <a
        {...shared}
        href={href}
        ref={(node) => {
          rootRef.current = node;
        }}
        onClick={onClick}
      >
        {inner}
      </a>
    );
  }

  return (
    <button
      {...shared}
      type={type}
      disabled={disabled || loading}
      ref={(node) => {
        rootRef.current = node;
      }}
      onClick={onClick}
    >
      {inner}
    </button>
  );
}
