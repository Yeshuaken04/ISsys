"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Loader2, MapPin, Navigation } from "lucide-react";
import { Draggable, gsap, prefersReducedMotion } from "@/lib/gsap";
import GeofenceRadar from "@/components/motion/GeofenceRadar";
import { OutOfBoundsState } from "@/components/motion/Loaders";
import { cn } from "@/lib/utils";
import type { ClockResult, PunchMethod } from "@/lib/types";

interface SwipeAttendanceCardProps {
  workerName: string;
  workerCode: string;
  zoneName: string;
  radiusM: number;
  direction: "in" | "out";
  geofence: { distanceM: number; within: boolean };
  scanning: boolean;
  onPunch: (method: PunchMethod) => Promise<ClockResult | null>;
  onRequestGps: () => void;
  swipeLabel?: string;
}

/**
 * Swipe-to-clock-in surface for the worker PWA. A GSAP-draggable thumb tracks
 * the gesture, a geofence radar sweeps in the background, and release past 80%
 * arms the punch with a haptic confirmation pattern.
 */
export default function SwipeAttendanceCard({
  workerName,
  workerCode,
  zoneName,
  radiusM,
  direction,
  geofence,
  scanning,
  onPunch,
  onRequestGps,
  swipeLabel,
}: SwipeAttendanceCardProps) {
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);
  const punchRef = useRef(onPunch);
  const [armed, setArmed] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    punchRef.current = onPunch;
  }, [onPunch]);

  const resetThumb = () => {
    const thumb = thumbRef.current;
    if (fillRef.current) fillRef.current.style.width = "22%";
    if (thumb) gsap.to(thumb, { x: 0, duration: 0.6, ease: "elastic.out(1, 0.6)" });
  };

  useEffect(() => {
    const thumb = thumbRef.current;
    const track = trackRef.current;
    if (!thumb || !track || done || busy || prefersReducedMotion()) return;

    const [instance] = Draggable.create(thumb, {
      type: "x",
      bounds: track,
      edgeResistance: 0.92,
      onDrag() {
        const max = Math.max(1, track.clientWidth - thumb.offsetWidth);
        const pct = Math.min(1, Math.max(0, this.x / max));
        if (fillRef.current) {
          fillRef.current.style.width = `${22 + pct * 78}%`;
        }
        const nextArmed = pct > 0.8;
        setArmed((prev) => (prev === nextArmed ? prev : nextArmed));
      },
      onRelease() {
        const max = Math.max(1, track.clientWidth - thumb.offsetWidth);
        const pct = this.x / max;

        if (pct > 0.8) {
          gsap.to(thumb, { x: max, duration: 0.2, ease: "power2.out" });
          if (fillRef.current) fillRef.current.style.width = "100%";
          setArmed(false);
          setDone(true);
          setBusy(true);
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            navigator.vibrate([26, 40, 30]);
          }
          void (async () => {
            await punchRef.current("swipe");
            setBusy(false);
            window.setTimeout(() => {
              setDone(false);
              resetThumb();
            }, 2200);
          })();
        } else {
          setArmed(false);
          gsap.to(thumb, {
            x: 0,
            duration: 0.55,
            ease: "elastic.out(1, 0.55)",
            overwrite: true,
          });
          if (fillRef.current) fillRef.current.style.width = "22%";
        }
      },
    });

    return () => {
      instance.kill();
    };
  }, [done, busy, direction]);

  const label =
    swipeLabel ?? (direction === "in" ? "Swipe to clock in" : "Swipe to clock out");

  return (
    <div className="flex flex-col gap-4">
      {/* Geofence radar */}
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-ocean-950/60 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-pearl-200/50">
              GPS geofence
            </p>
            <p className="mt-1 font-display text-[15px] font-semibold text-pearl-50">
              {zoneName}
            </p>
            <p
              className={cn(
                "mt-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10.5px]",
                geofence.within
                  ? "border-seafoam-400/40 bg-seafoam-500/10 text-seafoam-200"
                  : "border-coral-400/40 bg-coral-400/10 text-coral-200",
              )}
            >
              <MapPin className="size-3" aria-hidden />
              {geofence.distanceM} m from centroid · {radiusM} m radius
            </p>
          </div>
          <button
            type="button"
            onClick={onRequestGps}
            disabled={scanning}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/12 px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-pearl-100 transition-colors hover:border-seafoam-400/50 disabled:opacity-50"
          >
            {scanning ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Navigation className="size-3.5 text-seafoam-300" aria-hidden />
            )}
            {scanning ? "Fixing" : "Use GPS"}
          </button>
        </div>

        <div className="mt-2 flex justify-center">
          <GeofenceRadar
            radiusM={radiusM}
            distanceM={geofence.distanceM}
            within={geofence.within}
            scanning={!scanning}
            className="h-[150px] w-[150px]"
            label="Punch kiosk"
          />
        </div>
      </div>

      {!geofence.within ? (
        <OutOfBoundsState distanceM={geofence.distanceM} radiusM={radiusM} />
      ) : null}

      {/* Swipe track */}
      <div
        ref={trackRef}
        className="relative h-[68px] select-none overflow-hidden rounded-full border border-white/12 bg-ocean-950/70 p-1.5"
        data-cursor="drag"
      >
        <div
          ref={fillRef}
          className={cn(
            "absolute inset-y-1.5 left-1.5 rounded-full transition-[background] duration-300",
            done
              ? "bg-gradient-to-r from-seafoam-600 to-seafoam-300"
              : armed
                ? "bg-gradient-to-r from-seafoam-600 via-seafoam-500 to-sand-400"
                : "bg-seafoam-500/25",
          )}
          style={{ width: "22%" }}
          aria-hidden
        />

        <span
          className={cn(
            "absolute inset-0 grid place-items-center font-display text-[13.5px] font-bold tracking-tight transition-colors duration-200",
            armed || done ? "text-ocean-950" : "text-pearl-100",
          )}
          aria-hidden
        >
          {done
            ? direction === "in"
              ? "Clocked in"
              : "Clocked out"
            : armed
              ? "Release to confirm"
              : label}
        </span>

        <div
          ref={thumbRef}
          className={cn(
            "relative grid size-[56px] touch-none place-items-center rounded-full shadow-[0_14px_30px_-12px_rgba(0,0,0,0.8)]",
            done ? "bg-seafoam-300" : "bg-seafoam-500",
          )}
        >
          {done ? (
            <Check className="size-5 text-ocean-950" aria-hidden />
          ) : (
            <ArrowRight className="size-5 text-ocean-950" aria-hidden />
          )}
        </div>
      </div>

      {/* Keyboard / assistive fallback */}
      <button
        type="button"
        onClick={() => void onPunch("biometric")}
        disabled={busy}
        className="min-h-11 rounded-2xl border border-white/12 px-4 py-2.5 text-[12.5px] font-semibold text-pearl-100 transition-colors hover:border-seafoam-400/50 disabled:opacity-50"
      >
        {busy ? "Recording punch…" : `Or tap here to ${direction === "in" ? "clock in" : "clock out"}`}
      </button>

      <AnimatePresence>
        {done ? (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            role="status"
            aria-live="polite"
            className="rounded-2xl border border-seafoam-400/40 bg-seafoam-500/10 px-4 py-3 text-center text-[12.5px] font-semibold text-seafoam-100"
          >
            {workerName.split(" ")[0]} · {workerCode} — punch sent with
            geofence evidence.
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
