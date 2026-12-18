"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface OceanClockProps {
  className?: string;
  showDigital?: boolean;
  label?: string;
}

/** Interactive SVG clock face with animated hands (live local time). */
export default function OceanClock({
  className,
  showDigital = true,
  label = "Shift clock",
}: OceanClockProps) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const hours = now ? now.getHours() : 0;
  const minutes = now ? now.getMinutes() : 0;
  const seconds = now ? now.getSeconds() : 0;

  const secondAngle = seconds * 6;
  const minuteAngle = minutes * 6 + seconds * 0.1;
  const hourAngle = (hours % 12) * 30 + minutes * 0.5;

  const ticks = Array.from({ length: 12 });

  return (
    <div className={cn("flex items-center gap-4", className)}>
      <svg
        viewBox="0 0 120 120"
        className="size-[104px] shrink-0"
        role="img"
        aria-label={
          now
            ? `${label}: ${now.toLocaleTimeString("en-PH", {
                hour: "2-digit",
                minute: "2-digit",
              })}`
            : label
        }
      >
        <defs>
          <radialGradient id="clock-face" cx="35%" cy="25%" r="85%">
            <stop offset="0%" stopColor="#0E3355" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#04121F" stopOpacity="0.95" />
          </radialGradient>
          <linearGradient id="tide-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#00D4B2" />
            <stop offset="100%" stopColor="#E8C172" />
          </linearGradient>
        </defs>

        <circle cx="60" cy="60" r="56" fill="url(#clock-face)" />
        <circle
          cx="60"
          cy="60"
          r="56"
          fill="none"
          stroke="url(#tide-ring)"
          strokeOpacity="0.55"
          strokeWidth="1.5"
        />
        <circle
          cx="60"
          cy="60"
          r="49"
          fill="none"
          stroke="#00D4B2"
          strokeOpacity="0.28"
          strokeWidth="6"
          strokeDasharray="2 9"
          style={{ transformOrigin: "60px 60px", animation: "spin 26s linear infinite" }}
        />

        {ticks.map((_, i) => {
          const angle = (i * 30 * Math.PI) / 180;
          const r1 = i % 3 === 0 ? 40 : 43;
          const r2 = 47;
          return (
            <line
              key={i}
              x1={60 + Math.sin(angle) * r1}
              y1={60 - Math.cos(angle) * r1}
              x2={60 + Math.sin(angle) * r2}
              y2={60 - Math.cos(angle) * r2}
              stroke={i % 3 === 0 ? "#E8C172" : "#9FC5DF"}
              strokeOpacity={i % 3 === 0 ? 0.95 : 0.4}
              strokeWidth={i % 3 === 0 ? 2 : 1}
              strokeLinecap="round"
            />
          );
        })}

        <g
          style={{
            transform: `rotate(${hourAngle}deg)`,
            transformOrigin: "60px 60px",
            transition: "transform 500ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <line x1="60" y1="60" x2="60" y2="32" stroke="#FBFFFE" strokeWidth="4.5" strokeLinecap="round" />
        </g>
        <g
          style={{
            transform: `rotate(${minuteAngle}deg)`,
            transformOrigin: "60px 60px",
            transition: "transform 400ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <line x1="60" y1="60" x2="60" y2="22" stroke="#8FF3DE" strokeWidth="3" strokeLinecap="round" />
        </g>
        <g
          style={{
            transform: `rotate(${secondAngle}deg)`,
            transformOrigin: "60px 60px",
          }}
        >
          <line x1="60" y1="66" x2="60" y2="18" stroke="#FF8A5B" strokeWidth="1.4" strokeLinecap="round" />
        </g>

        <circle cx="60" cy="60" r="5" fill="#E8C172" />
        <circle cx="60" cy="60" r="2" fill="#04121F" />
      </svg>

      {showDigital ? (
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-pearl-200/55">
            {label}
          </p>
          <p className="font-display text-3xl font-semibold tabular-nums tracking-tight text-pearl-50">
            {now
              ? now.toLocaleTimeString("en-PH", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "--:--"}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-seafoam-300/80">
            {now
              ? now.toLocaleDateString("en-PH", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })
              : "—"}
          </p>
        </div>
      ) : null}
    </div>
  );
}
