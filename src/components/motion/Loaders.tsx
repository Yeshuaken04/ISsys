import { cn } from "@/lib/utils";

/** Wave-shimmer skeleton block for slow satellite-internet resort connections. */
export function WaveSkeleton({
  className,
  lines = 1,
  rounded = "rounded-xl",
}: {
  className?: string;
  lines?: number;
  rounded?: string;
}) {
  return (
    <div className={cn("flex w-full flex-col gap-2", className)} aria-hidden>
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "shimmer-base h-3 bg-[var(--surface-muted)]",
            rounded,
            i === lines - 1 && lines > 1 ? "w-2/3" : "w-full",
          )}
        />
      ))}
    </div>
  );
}

/** Table skeleton matching the live attendance roster density. */
export function RosterSkeleton({ rows = 7 }: { rows?: number }) {
  return (
    <div className="surface-paper rounded-[10px] p-4" aria-hidden>
      <div className="mb-4 flex items-center gap-3">
        <div className="shimmer-base size-9 rounded-full bg-[var(--surface-muted)]" />
        <WaveSkeleton className="max-w-[220px]" lines={2} />
      </div>
      <div className="space-y-2.5">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="grid grid-cols-[1.6fr_1fr_0.8fr_0.8fr] items-center gap-3 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg)] p-3"
          >
            <WaveSkeleton />
            <WaveSkeleton />
            <WaveSkeleton />
            <WaveSkeleton />
          </div>
        ))}
      </div>
    </div>
  );
}

/** SVG ocean buoy spinner — the IS SYSTEM loading mark. */
export function BuoySpinner({
  className,
  label = "Syncing with the tide…",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <div
      className={cn("flex flex-col items-center gap-3", className)}
      role="status"
      aria-live="polite"
    >
      <svg viewBox="0 0 96 96" className="size-20" aria-hidden>
        <defs>
          <linearGradient id="buoy-water" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2BB3E0" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#12293A" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <circle
          cx="48"
          cy="48"
          r="38"
          fill="none"
          stroke="url(#buoy-water)"
          strokeWidth="1.5"
          strokeDasharray="4 8"
          className="origin-center animate-spin-slow"
        />
        <g style={{ animation: "buoy-bob 2.4s ease-in-out infinite", transformOrigin: "48px 52px" }}>
          <path d="M48 20 L60 46 H36 Z" fill="#F6CF5E" />
          <rect x="40" y="46" width="16" height="12" rx="4" fill="#F4C04A" />
          <circle cx="48" cy="52" r="3" fill="#12293A" opacity="0.7" />
        </g>
        <path
          d="M14 62 q10 -7 17 0 t17 0 t17 0 t17 0"
          fill="none"
          stroke="#2BB3E0"
          strokeWidth="2"
          strokeLinecap="round"
          style={{ animation: "wave 2.8s ease-in-out infinite" }}
        />
        <path
          d="M14 72 q10 -6 17 0 t17 0 t17 0 t17 0"
          fill="none"
          stroke="#2BB3E0"
          strokeOpacity="0.45"
          strokeWidth="2"
          strokeLinecap="round"
          style={{ animation: "wave 3.6s ease-in-out infinite reverse" }}
        />
      </svg>
      <p className="text-xs font-medium tracking-wide text-[var(--fg-muted)]">{label}</p>
    </div>
  );
}

/** Empty-state illustration (e.g. "No pending shift conflicts"). */
export function CalmWatersState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 px-6 py-12 text-center">
      <svg viewBox="0 0 200 120" className="w-[220px]" aria-hidden>
        <circle cx="100" cy="52" r="26" fill="#2BB3E0" opacity="0.12" />
        <circle cx="100" cy="52" r="26" fill="none" stroke="#2BB3E0" strokeOpacity="0.5" strokeDasharray="3 6" />
        <path
          d="M84 54 l10 11 l22 -26"
          fill="none"
          stroke="#2BB3E0"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20 92 q22 -14 40 0 t40 0 t40 0 t40 0"
          fill="none"
          stroke="#F6CF5E"
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{ animation: "wave 4s ease-in-out infinite" }}
        />
        <path
          d="M20 104 q22 -12 40 0 t40 0 t40 0 t40 0"
          fill="none"
          stroke="#2BB3E0"
          strokeOpacity="0.4"
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{ animation: "wave 5.4s ease-in-out infinite reverse" }}
        />
      </svg>
      <div>
        <p className="font-display text-base font-semibold text-[var(--fg-heading)]">{title}</p>
        <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-[var(--fg-muted)]">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}

/** GPS-out-of-geofence error illustration. */
export function OutOfBoundsState({ distanceM, radiusM }: { distanceM: number; radiusM: number }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[10px] border border-coral-400/25 bg-coral-500/5 p-6 text-center">
      <svg viewBox="0 0 160 110" className="w-[190px]" aria-hidden>
        <circle cx="80" cy="55" r="34" fill="none" stroke="#2BB3E0" strokeOpacity="0.45" strokeDasharray="4 6" />
        <circle cx="80" cy="55" r="20" fill="#2BB3E0" opacity="0.1" />
        <path d="M80 55 l32 -26" stroke="#F4C04A" strokeWidth="2" strokeDasharray="3 4" />
        <circle cx="112" cy="29" r="8" fill="#F4C04A" />
        <circle cx="112" cy="29" r="13" fill="none" stroke="#F4C04A" strokeOpacity="0.5">
          <animate attributeName="r" values="8;18;8" dur="2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.7;0;0.7" dur="2s" repeatCount="indefinite" />
        </circle>
      </svg>
      <p className="font-display text-sm font-semibold text-[#7A5200]">
        GPS out of coastal geofence bounds
      </p>
      <p className="max-w-xs text-[12.5px] leading-relaxed text-[var(--fg-muted)]">
        You are {distanceM} m from the zone centroid — the geofence radius is {radiusM} m.
        Step closer to the resort boundary, or flag this punch for supervisor verification.
      </p>
    </div>
  );
}
