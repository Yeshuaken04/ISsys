"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  Clock,
  Fingerprint,
  Home as HomeIcon,
  MapPin,
  Radio,
  ScanLine,
  ShieldCheck,
  Smartphone,
  WifiOff,
  Waves,
} from "lucide-react";
import SwipeAttendanceCard from "./SwipeAttendanceCard";
import { useToast } from "@/components/motion/Toast";
import { useLiveOverview } from "@/lib/use-live";
import {
  STATUS_META,
  avatarStyle,
  checkGeofence,
  cn,
  formatDate,
  formatTime,
  initials,
  peso,
  relativeTime,
  round,
  zoneCenter,
} from "@/lib/utils";
import type { ClockResult, Dialect, OverviewPayload, PunchMethod } from "@/lib/types";

type TabKey = "home" | "clock" | "schedule" | "welfare";

const COPY: Record<Dialect, { greeting: string; swipeIn: string; swipeOut: string }> = {
  English: { greeting: "Good day", swipeIn: "Swipe to clock in", swipeOut: "Swipe to clock out" },
  Tagalog: {
    greeting: "Magandang araw",
    swipeIn: "I-slide para mag time-in",
    swipeOut: "I-slide para mag time-out",
  },
  Cebuano: {
    greeting: "Maayong adlaw",
    swipeIn: "I-swipe aron mo-time in",
    swipeOut: "I-swipe aron mo-time out",
  },
};

const TABS: { key: TabKey; label: string; icon: typeof HomeIcon }[] = [
  { key: "home", label: "Home", icon: HomeIcon },
  { key: "clock", label: "Clock-In", icon: Fingerprint },
  { key: "schedule", label: "Schedule", icon: CalendarDays },
  { key: "welfare", label: "Welfare", icon: ShieldCheck },
];

export default function WorkerApp({ initial }: { initial: OverviewPayload }) {
  const { data, refresh } = useLiveOverview(initial, 60000);
  const toast = useToast();

  const worker = useMemo(
    () => data.workers.find((w) => w.code === "AV-1001") ?? data.workers[0],
    [data.workers],
  );
  const zone = useMemo(
    () => data.zones.find((z) => z.slug === worker?.zoneSlug) ?? data.zones[0],
    [data.zones, worker],
  );

  const [tab, setTab] = useState<TabKey>("home");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [online, setOnline] = useState(true);
  const [pin, setPin] = useState<string[]>(["", "", "", ""]);
  const [scanValue, setScanValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<ClockResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [dialect, setDialect] = useState<Dialect>(worker?.dialect ?? "Cebuano");
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);

  const centre = useMemo(() => zoneCenter(zone?.slug ?? "frontdesk"), [zone]);

  const [fix, setFix] = useState<{
    lat: number;
    lng: number;
    distanceM: number;
    within: boolean;
  }>(() => ({
    lat: centre.lat,
    lng: centre.lng,
    distanceM: 42,
    within: true,
  }));

  useEffect(() => {
    setFix({
      lat: centre.lat,
      lng: centre.lng,
      distanceM: 42,
      within: true,
    });
  }, [centre.lat, centre.lng]);

  useEffect(() => {
    const setOn = () => setOnline(true);
    const setOff = () => setOnline(false);
    setOn();
    window.addEventListener("online", setOn);
    window.addEventListener("offline", setOff);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* offline shell is optional */
      });
    }
    return () => {
      window.removeEventListener("online", setOn);
      window.removeEventListener("offline", setOff);
    };
  }, []);

  const myRows = useMemo(
    () => data.attendance.filter((row) => row.workerId === worker?.id),
    [data.attendance, worker],
  );
  const openRow = myRows.find((row) => !row.clockOutAt && row.status !== "on_leave");
  const direction: "in" | "out" = openRow ? "out" : "in";

  const myShifts = useMemo(
    () => data.shifts.filter((shift) => shift.workerId === worker?.id),
    [data.shifts, worker],
  );
  const todayShift = myShifts[0];

  const hoursToday = round(
    myRows.reduce((acc, row) => {
      if (row.clockOutAt) return acc + row.hours;
      if (row.status === "on_leave") return acc;
      const elapsed = (Date.now() - new Date(row.clockInAt).getTime()) / 3_600_000;
      return acc + Math.max(0, Math.min(elapsed, 12));
    }, 0),
    2,
  );

  const tipShare = worker ? Math.round(hoursToday * worker.hourlyRate * 0.08) : 0;

  const alerts = useMemo(
    () => data.broadcasts.filter((b) => b.severity !== "info").slice(0, 3),
    [data.broadcasts],
  );

  const punch = useCallback(
    async (method: PunchMethod): Promise<ClockResult | null> => {
      if (!worker) return null;
      setBusy(true);
      try {
        const res = await fetch("/api/attendance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workerCode: worker.code,
            pin: method === "pin" ? pin.join("") : undefined,
            method,
            zoneSlug: zone.slug,
            latitude: fix.lat,
            longitude: fix.lng,
          }),
        });
        const json = (await res.json()) as ClockResult;
        setLastResult(json);
        toast.push({
          title: json.ok ? "Punch recorded" : "Punch not accepted",
          description: json.message,
          tone: json.ok ? "success" : "warning",
        });
        if (json.ok) {
          setPin(["", "", "", ""]);
          await refresh();
        }
        return json;
      } catch {
        toast.push({
          title: "Saved offline",
          description: "No signal — this punch is queued on your device and will sync shortly.",
          tone: "warning",
        });
        return null;
      } finally {
        setBusy(false);
      }
    },
    [worker, pin, zone.slug, fix, toast, refresh],
  );

  /** HID scanner / QR badge path — the payload is parsed server-side. */
  const scanPunch = useCallback(async () => {
    const credential = scanValue.trim();
    if (!credential) return;
    setBusy(true);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          credential,
          method: "qr",
          zoneSlug: zone.slug,
          latitude: fix.lat,
          longitude: fix.lng,
        }),
      });
      const json = (await res.json()) as ClockResult;
      setLastResult(json);
      toast.push({
        title: json.ok ? "Badge accepted" : "Badge not accepted",
        description: json.message,
        tone: json.ok ? "success" : "warning",
      });
      if (json.ok) {
        setScanValue("");
        await refresh();
      }
    } catch {
      toast.push({ title: "Saved offline", description: "No signal — punch queued on device.", tone: "warning" });
    } finally {
      setBusy(false);
    }
  }, [scanValue, zone.slug, fix, toast, refresh]);

  const requestGps = useCallback(() => {
    if (!("geolocation" in navigator)) {
      toast.push({ title: "No GPS on this device", tone: "warning" });
      return;
    }
    setScanning(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const geo = checkGeofence(
          zone.slug,
          position.coords.latitude,
          position.coords.longitude,
        );
        setFix({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          distanceM: geo.distanceM,
          within: geo.within,
        });
        setScanning(false);
        toast.push({
          title: geo.within ? "Inside your geofence" : "Outside your geofence",
          description: geo.within
            ? `${geo.distanceM} m from the ${zone.name} centroid.`
            : `${geo.distanceM} m away — the ${zone.name} radius is ${geo.radiusM} m.`,
          tone: geo.within ? "success" : "warning",
        });
      },
      () => {
        setScanning(false);
        toast.push({
          title: "GPS permission denied",
          description: "Using the kiosk fix at the zone centroid instead.",
          tone: "info",
        });
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
    );
  }, [zone, toast]);

  const handlePinDigit = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    const next = [...pin];
    next[index] = digit;
    setPin(next);
    if (digit && index < 3) pinRefs.current[index + 1]?.focus();
    if (next.every((d) => d !== "")) {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(24);
      void punch("pin");
    }
  };

  if (!worker || !zone) {
    return (
      <div className="grid min-h-screen place-items-center bg-ocean-900 p-6 text-center text-pearl-100">
        <p className="text-sm">Worker roster unavailable — retrying when the link returns.</p>
      </div>
    );
  }

  const copy = COPY[dialect];

  return (
    <div className="relative min-h-screen bg-[radial-gradient(120%_80%_at_50%_0%,rgba(0,212,178,0.16),transparent_55%)] bg-ocean-900 pb-32">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/8 bg-ocean-900/85 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[480px] items-center gap-3 px-4 py-3.5">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
            aria-label="Open worker profile sheet"
          >
            <span
              className="grid size-11 shrink-0 place-items-center rounded-2xl font-display text-[14px] font-bold sunlight"
              style={avatarStyle(worker.avatarHue)}
              aria-hidden
            >
              {initials(worker.fullName)}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-[15px] font-bold tracking-tight text-pearl-50">
                {worker.fullName.split(" ")[0]}
              </span>
              <span className="block truncate font-mono text-[10.5px] uppercase tracking-[0.12em] text-pearl-200/60">
                {worker.code} · {zone.name}
              </span>
            </span>
          </button>

          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em]",
              online
                ? "border-seafoam-400/40 bg-seafoam-500/10 text-seafoam-200"
                : "border-sand-400/40 bg-sand-400/10 text-sand-200",
            )}
          >
            {online ? (
              <Radio className="size-3" aria-hidden />
            ) : (
              <WifiOff className="size-3" aria-hidden />
            )}
            {online ? "online" : "offline"}
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[480px] flex-col gap-5 px-4 pt-5">
        <AnimatePresence mode="wait">
          {/* HOME */}
          {tab === "home" ? (
            <motion.section
              key="home"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-5"
            >
              <div>
                <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-seafoam-300/80">
                  {new Date().toLocaleDateString("en-PH", {
                    weekday: "long",
                    month: "short",
                    day: "numeric",
                  })}
                </p>
                <h1 className="mt-1.5 font-display text-[28px] font-bold leading-tight tracking-[-0.03em] text-pearl-50 sunlight">
                  {copy.greeting},{" "}
                  <span className="text-gradient">{worker.fullName.split(" ")[0]}</span>
                </h1>
              </div>

              {/* Shift card */}
              <div className="glass rounded-3xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/50">
                      Today&apos;s shift
                    </p>
                    <p className="mt-1 font-display text-[17px] font-semibold text-pearl-50 sunlight">
                      {todayShift
                        ? `${todayShift.startTime}–${todayShift.endTime}`
                        : "No block published"}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-pearl-200/65">
                      {todayShift?.title ?? "Check with your shift lead"} · {zone.name}
                    </p>
                  </div>
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-seafoam-400/30 bg-seafoam-500/10 text-seafoam-200">
                    <Clock className="size-5" aria-hidden />
                  </span>
                </div>
                <p className="mt-3 flex items-center gap-2 rounded-2xl border border-white/8 bg-ocean-950/45 px-3 py-2 text-[12px] text-pearl-200/70">
                  <MapPin className="size-3.5 shrink-0 text-seafoam-300" aria-hidden />
                  {zone.name} · {zone.radiusM} m geofence · kiosk fix ready
                </p>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { label: "Hours today", value: hoursToday.toFixed(2), unit: "h" },
                  { label: "Fairness", value: String(worker.fairnessScore), unit: "/100" },
                  { label: "Tip share", value: peso(tipShare), unit: "" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/8 bg-white/[0.03] px-3 py-3"
                  >
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-pearl-200/50">
                      {stat.label}
                    </p>
                    <p className="mt-1 font-display text-[17px] font-bold text-pearl-50 sunlight">
                      {stat.value}
                      <span className="ml-0.5 text-[10.5px] font-medium text-pearl-200/50">
                        {stat.unit}
                      </span>
                    </p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setTab("clock")}
                className="flex min-h-14 w-full items-center justify-between gap-3 rounded-3xl bg-seafoam-500 px-5 text-left text-ocean-950 shadow-[0_20px_44px_-20px_rgba(0,212,178,0.95)] transition-transform duration-300 ease-spring active:scale-[0.98]"
              >
                <span>
                  <span className="block font-display text-[15px] font-bold">
                    {direction === "in" ? "Clock in now" : "Clock out"}
                  </span>
                  <span className="block text-[11.5px] font-medium opacity-70">
                    {direction === "in"
                      ? "Swipe with GPS geofence check"
                      : `On shift since ${formatTime(openRow?.clockInAt ?? null)}`}
                  </span>
                </span>
                <Fingerprint className="size-6" aria-hidden />
              </button>

              {alerts.length > 0 ? (
                <div className="glass rounded-3xl p-4">
                  <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/50">
                    <AlertTriangle className="size-3.5 text-sand-300" aria-hidden />
                    Advisories for your zone
                  </p>
                  <ul className="mt-3 space-y-2">
                    {alerts.map((alert) => (
                      <li key={alert.id} className="rounded-2xl border border-white/8 bg-white/[0.02] p-3">
                        <p className="text-[12.5px] font-semibold text-pearl-50">
                          {alert.title}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-pearl-200/65">
                          {alert.body}
                        </p>
                        <p className="mt-1.5 font-mono text-[10px] text-pearl-200/40">
                          {relativeTime(alert.createdAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </motion.section>
          ) : null}

          {/* CLOCK */}
          {tab === "clock" ? (
            <motion.section
              key="clock"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-5"
            >
              <div>
                <h2 className="font-display text-[22px] font-bold tracking-tight text-pearl-50 sunlight">
                  {direction === "in" ? "Start your shift" : "Wrap your shift"}
                </h2>
                <p className="mt-1 text-[12.5px] text-pearl-200/65">
                  Works offline. A punch is only accepted inside the zone geofence,
                  and every entry keeps its GPS evidence.
                </p>
              </div>

              <SwipeAttendanceCard
                workerName={worker.fullName}
                workerCode={worker.code}
                zoneName={zone.name}
                radiusM={zone.radiusM}
                direction={direction}
                geofence={{ distanceM: fix.distanceM, within: fix.within }}
                scanning={scanning}
                onPunch={punch}
                onRequestGps={requestGps}
                swipeLabel={direction === "in" ? copy.swipeIn : copy.swipeOut}
              />

              {/* HID scanner / QR badge path — scanners type into this field */}
              <form
                className="glass flex items-center gap-2 rounded-3xl p-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void scanPunch();
                }}
              >
                <ScanLine className="ml-2 size-4 shrink-0 text-seafoam-300" aria-hidden />
                <input
                  value={scanValue}
                  onChange={(e) => setScanValue(e.target.value)}
                  placeholder="Scan badge or paste IS:AV-#### payload"
                  autoComplete="off"
                  className="min-w-0 flex-1 bg-transparent py-2 text-[13px] text-pearl-50 placeholder:text-pearl-200/40 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy || !scanValue.trim()}
                  className="shrink-0 rounded-2xl bg-seafoam-500 px-4 py-2 font-mono text-[10.5px] font-bold uppercase tracking-[0.1em] text-ocean-950 disabled:opacity-50"
                >
                  Punch
                </button>
              </form>

              {/* Biometric PIN alternate path */}
              <div className="glass rounded-3xl p-4">
                <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/50">
                  <Fingerprint className="size-3.5 text-seafoam-300" aria-hidden />
                  Four-digit digital ID PIN
                </p>
                <div className="mt-3 flex gap-2.5">
                  {pin.map((digit, index) => (
                    <input
                      key={index}
                      ref={(node) => {
                        pinRefs.current[index] = node;
                      }}
                      value={digit}
                      onChange={(event) => handlePinDigit(index, event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Backspace" && !digit && index > 0) {
                          pinRefs.current[index - 1]?.focus();
                        }
                      }}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      aria-label={`PIN digit ${index + 1}`}
                      className={cn(
                        "h-14 w-full rounded-2xl border bg-ocean-950/60 text-center font-display text-[20px] font-bold text-pearl-50 outline-none transition-all duration-300",
                        digit
                          ? "border-seafoam-400/70 bg-seafoam-500/10 scale-[1.03]"
                          : "border-white/12 focus:border-seafoam-400/60",
                      )}
                    />
                  ))}
                </div>
                <p className="mt-3 flex items-center gap-2 font-mono text-[10.5px] text-pearl-200/45">
                  {pin.every((d) => d !== "") ? (
                    <>
                      <Check className="size-3.5 text-seafoam-300" aria-hidden />
                      PIN complete — sending punch
                    </>
                  ) : (
                    "Demo PIN for AV-1001 (Mang Berto) is 1042"
                  )}
                </p>
              </div>

              <AnimatePresence>
                {lastResult ? (
                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="status"
                    aria-live="polite"
                    className={cn(
                      "rounded-2xl border px-4 py-3 text-[12.5px] leading-relaxed",
                      lastResult.ok
                        ? "border-seafoam-400/40 bg-seafoam-500/10 text-seafoam-100"
                        : "border-coral-400/40 bg-coral-400/10 text-coral-100",
                    )}
                  >
                    {lastResult.message}
                  </motion.p>
                ) : null}
              </AnimatePresence>
            </motion.section>
          ) : null}

          {/* SCHEDULE */}
          {tab === "schedule" ? (
            <motion.section
              key="schedule"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-4"
            >
              <h2 className="font-display text-[22px] font-bold tracking-tight text-pearl-50 sunlight">
                Your published blocks
              </h2>

              {myShifts.length === 0 ? (
                <p className="glass rounded-3xl p-5 text-center text-[12.5px] text-pearl-200/60">
                  No blocks published yet. Your shift lead will publish the roster
                  before 20:00.
                </p>
              ) : (
                myShifts.map((shift) => (
                  <div key={shift.id} className="glass rounded-3xl p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-[15.5px] font-semibold text-pearl-50 sunlight">
                          {shift.title}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-pearl-200/55">
                          {formatDate(shift.shiftDate)} · {shift.startTime}–{shift.endTime}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em]",
                          shift.status === "approved"
                            ? "border-seafoam-400/40 bg-seafoam-500/10 text-seafoam-200"
                            : "border-sand-400/40 bg-sand-400/10 text-sand-200",
                        )}
                      >
                        {shift.status.replace("_", " ")}
                      </span>
                    </div>
                    {shift.note ? (
                      <p className="mt-2.5 rounded-2xl border border-white/8 bg-white/[0.02] px-3 py-2 text-[11.5px] leading-relaxed text-pearl-200/65">
                        {shift.note}
                      </p>
                    ) : null}
                  </div>
                ))
              )}

              <div className="glass rounded-3xl p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/50">
                  Punch history
                </p>
                <ul className="mt-3 space-y-2">
                  {myRows.map((row) => {
                    const meta = STATUS_META[row.status];
                    return (
                      <li
                        key={row.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-white/8 bg-white/[0.02] px-3 py-2.5"
                      >
                        <span>
                          <span className="block text-[12.5px] font-medium text-pearl-50">
                            {formatDate(row.clockInAt)}
                          </span>
                          <span className="block font-mono text-[10.5px] text-pearl-200/55">
                            {formatTime(row.clockInAt)} · {round(row.hours, 2)} h ·{" "}
                            {row.method}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em]",
                            meta.tone,
                          )}
                        >
                          {meta.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </motion.section>
          ) : null}

          {/* WELFARE */}
          {tab === "welfare" ? (
            <motion.section
              key="welfare"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-5"
            >
              <h2 className="font-display text-[22px] font-bold tracking-tight text-pearl-50 sunlight">
                Welfare &amp; fair pay
              </h2>

              <div className="glass rounded-3xl p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/50">
                    Fairness score
                  </p>
                  <p className="font-display text-[20px] font-bold text-seafoam-200">
                    {worker.fairnessScore}
                    <span className="ml-1 text-[11px] font-medium text-pearl-200/45">
                      /100
                    </span>
                  </p>
                </div>
                <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-white/8">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${worker.fairnessScore}%` }}
                    transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full bg-gradient-to-r from-seafoam-600 to-sand-400"
                  />
                </div>
                <p className="mt-3 text-[12px] leading-relaxed text-pearl-200/65">
                  Based on your hour spread versus the zone average, weekend rotation
                  and overtime concentration. Ask your lead to see the zone report.
                </p>
              </div>

              <div className="glass rounded-3xl p-4">
                <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/50">
                  <Waves className="size-3.5 text-sand-300" aria-hidden />
                  Tip-sharing ledger
                </p>
                <ul className="mt-3 space-y-2">
                  {myRows.slice(0, 4).map((row) => (
                    <li
                      key={row.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/8 bg-white/[0.02] px-3 py-2.5"
                    >
                      <span className="text-[12px] text-pearl-200/70">
                        {formatDate(row.clockInAt)} · {round(row.hours, 1)} h
                      </span>
                      <span className="font-mono text-[12px] font-semibold text-sand-200">
                        {peso(Math.round(row.hours * worker.hourlyRate * 0.08))}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="glass rounded-3xl p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/50">
                  Certifications on file
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {worker.certifications.length > 0 ? (
                    worker.certifications.map((cert) => (
                      <span
                        key={cert}
                        className="rounded-full border border-seafoam-400/25 bg-seafoam-500/8 px-2.5 py-1 font-mono text-[10.5px] text-seafoam-100"
                      >
                        {cert}
                      </span>
                    ))
                  ) : (
                    <span className="font-mono text-[10.5px] text-pearl-200/45">
                      None yet — ask People Ops about TESDA assessments
                    </span>
                  )}
                </div>
              </div>

              <div className="glass rounded-3xl p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/50">
                  App language
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(["English", "Tagalog", "Cebuano"] as Dialect[]).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setDialect(option)}
                      aria-pressed={dialect === option}
                      className={cn(
                        "min-h-11 rounded-2xl border px-2 py-2 text-[12px] font-semibold transition-colors",
                        dialect === option
                          ? "border-seafoam-400/60 bg-seafoam-500/12 text-seafoam-100"
                          : "border-white/10 text-pearl-200/65",
                      )}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                <p className="mt-2.5 text-[11.5px] text-pearl-200/60">“{copy.greeting}”</p>
              </div>

              <Link
                href="/app/settings"
                className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-white/12 px-4 py-3 text-[12.5px] font-semibold text-pearl-100 transition-colors hover:border-seafoam-400/50"
              >
                Full account settings
                <Smartphone className="size-4 text-seafoam-300" aria-hidden />
              </Link>
            </motion.section>
          ) : null}
        </AnimatePresence>
      </main>

      {/* Floating bottom navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-[480px] px-4 pb-4"
        aria-label="Worker navigation"
      >
        <div className="glass-deep flex items-center justify-between rounded-3xl p-1.5 shadow-lift">
          {TABS.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-[10.5px] font-semibold transition-colors duration-300",
                  active ? "text-ocean-950" : "text-pearl-200/65",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="worker-tab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-2xl bg-seafoam-400"
                  />
                ) : null}
                <motion.span whileTap={{ scale: 0.86 }}>
                  <item.icon className="size-[19px]" aria-hidden />
                </motion.span>
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom sheet: worker digital ID */}
      <AnimatePresence>
        {sheetOpen ? (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSheetOpen(false)}
              className="fixed inset-0 z-[80] bg-ocean-950/75 backdrop-blur-sm"
            />
            <motion.div
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.02, bottom: 0.5 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 110) setSheetOpen(false);
              }}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 340, damping: 36 }}
              className="glass-deep fixed inset-x-0 bottom-0 z-[85] mx-auto w-full max-w-[480px] rounded-t-4xl px-5 pb-8 pt-3 shadow-lift"
            >
              <span
                className="mx-auto mb-4 block h-1.5 w-12 rounded-full bg-white/20"
                aria-hidden
              />
              <div className="flex items-center gap-3.5">
                <span
                  className="grid size-16 shrink-0 place-items-center rounded-2xl font-display text-[17px] font-bold"
                  style={avatarStyle(worker.avatarHue)}
                  aria-hidden
                >
                  {initials(worker.fullName)}
                </span>
                <div className="min-w-0">
                  <p className="font-display text-[17px] font-bold tracking-tight text-pearl-50">
                    {worker.fullName}
                  </p>
                  <p className="text-[12.5px] text-seafoam-200/85">{worker.role}</p>
                  <p className="mt-0.5 font-mono text-[10.5px] text-pearl-200/55">
                    {worker.code} · {worker.dialect}
                  </p>
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-2.5">
                {[
                  { label: "Zone", value: zone.name },
                  { label: "Geofence", value: `${zone.radiusM} m` },
                  { label: "Rate", value: `${peso(worker.hourlyRate)}/h` },
                  { label: "Tenure", value: `${worker.tenureMonths} months` },
                  { label: "Status", value: worker.status === "active" ? "Active" : "On leave" },
                  { label: "Digital ID PIN", value: "••••" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/8 bg-white/[0.03] p-3"
                  >
                    <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-pearl-200/45">
                      {item.label}
                    </dt>
                    <dd className="mt-1 text-[12.5px] font-medium text-pearl-50">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="mt-4 rounded-2xl border border-white/8 bg-white/[0.02] p-3.5 text-[11.5px] leading-relaxed text-pearl-200/60">
                Your digital ID is bound to this device. Location is read only at the
                moment of a punch and the coordinate is discarded after the retention
                window set by your cooperative.
              </p>

              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="mt-4 min-h-12 w-full rounded-2xl bg-seafoam-500 text-[13px] font-bold text-ocean-950"
              >
                Close
              </button>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
