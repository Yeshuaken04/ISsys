"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  Check,
  LayoutGrid,
  RefreshCw,
  Rows3,
  Search,
  X,
} from "lucide-react";
import { Flip, gsap, prefersReducedMotion } from "@/lib/motion";
import { StatusPill } from "@/components/motion/Overlays";
import { useToast } from "@/components/motion/Toast";
import { useLiveOverview } from "@/lib/use-live";
import {
  STATUS_META,
  ZONE_CODE,
  avatarStyle,
  cn,
  formatTime,
  initials,
  relativeTime,
} from "@/lib/utils";
import type { AttendanceStatus, CorrectionRequest, OverviewPayload } from "@/lib/types";

type View = "table" | "grid";
type SortKey = "workerName" | "zoneName" | "clockInAt" | "hours" | "status";

export default function LiveAttendanceWorkspace({ initial }: { initial: OverviewPayload }) {
  const { data, refresh, refreshing, lastSync } = useLiveOverview(initial);
  const toast = useToast();

  const [tab, setTab] = useState<"log" | "corrections">("log");
  const [view, setView] = useState<View>("table");
  const [zone, setZone] = useState("all");
  const [status, setStatus] = useState<"all" | AttendanceStatus>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "clockInAt",
    dir: "desc",
  });
  const [corrections, setCorrections] = useState<CorrectionRequest[]>(initial.corrections);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  const captureFlip = useCallback(() => {
    if (prefersReducedMotion()) return;
    const nodes = boardRef.current?.querySelectorAll("[data-flip-id]");
    if (nodes && nodes.length > 0) flipState.current = Flip.getState(nodes);
  }, []);

  useLayoutEffect(() => {
    const state = flipState.current;
    if (!state) return;
    flipState.current = null;
    Flip.from(state, {
      duration: 0.24,
      ease: "tide-out",
      stagger: 0.008,
      absolute: true,
      scale: true,
    });
  }, [view, zone, status, query, sort]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = data.attendance.filter((r) => {
      if (zone !== "all" && r.zoneSlug !== zone) return false;
      if (status !== "all" && r.status !== status) return false;
      if (!q) return true;
      return (
        r.workerName.toLowerCase().includes(q) ||
        r.workerCode.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q) ||
        r.barangay.toLowerCase().includes(q)
      );
    });
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sort.key === "workerName") return a.workerName.localeCompare(b.workerName) * dir;
      if (sort.key === "zoneName") return a.zoneName.localeCompare(b.zoneName) * dir;
      if (sort.key === "hours") return (a.hours - b.hours) * dir;
      if (sort.key === "status") return a.status.localeCompare(b.status) * dir;
      return (new Date(a.clockInAt).getTime() - new Date(b.clockInAt).getTime()) * dir;
    });
  }, [data.attendance, zone, status, query, sort]);

  const pendingCorr = corrections.filter((c) => c.status === "pending").length;

  const resolveCorrection = async (id: number, decision: "approved" | "rejected") => {
    setCorrections((prev) => prev.map((c) => (c.id === id ? { ...c, status: decision } : c)));
    try {
      await fetch("/api/corrections", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: decision }),
      });
      toast.push({
        title: `Correction ${decision}`,
        description: `Attendance audit entry #${id} updated.`,
        tone: decision === "approved" ? "success" : "info",
      });
    } catch {
      toast.push({ title: "Updated locally", tone: "info" });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11.5px] text-[#0A5C8A] font-medium">
            Rules: 10m grace · 60m absent · 30m OT approval · 60m meal break
          </p>
          <h2 className="mt-1 font-display text-[clamp(1.6rem,3vw,2.1rem)] font-semibold text-[var(--fg-heading)]">
            Live Attendance ({rows.length} records)
          </h2>
          <p className="font-mono text-[10.5px] text-[var(--fg-muted)]">
            Synced {relativeTime(lastSync)} · {data.stats.onSite} on duty · {data.stats.late} late · {data.stats.absent} absent
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[6px] border border-[var(--hairline-strong)] bg-[var(--surface)] p-0.5">
            <button
              type="button"
              onClick={() => setTab("log")}
              className={cn(
                "rounded-[4px] px-3 py-1.5 text-[12px] font-medium",
                tab === "log" ? "bg-[#14212B] text-[#FFFFFF]" : "text-[var(--fg-muted)]",
              )}
            >
              Attendance Log
            </button>
            <button
              type="button"
              onClick={() => setTab("corrections")}
              className={cn(
                "rounded-[4px] px-3 py-1.5 text-[12px] font-medium",
                tab === "corrections" ? "bg-[#14212B] text-[#FFFFFF]" : "text-[var(--fg-muted)]",
              )}
            >
              Corrections ({pendingCorr})
            </button>
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 text-[12px] font-medium"
          >
            <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} /> Sync
          </button>
        </div>
      </div>

      {tab === "corrections" ? (
        <section className="surface-paper rounded-[10px] p-5 sm:p-6">
          <h3 className="font-display text-[18px] font-semibold text-[var(--fg-heading)]">
            Attendance Correction Requests
          </h3>
          <p className="mt-1 text-[13px] text-[var(--fg-muted)]">
            Every correction preserves the worker&apos;s stated reason and supervisor verdict.
          </p>
          <ul className="mt-5 space-y-3">
            {corrections.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/app/employees/${c.workerId}`}
                      className="font-display text-[15.5px] font-semibold text-[var(--fg-heading)] hover:text-[#0A5C8A]"
                    >
                      {c.workerName}
                    </Link>
                    <span className="font-mono text-[10.5px] text-[var(--fg-muted)]">
                      {c.workerCode} · {c.attendanceDate} · {c.requestedIn}–{c.requestedOut}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] text-[var(--fg)]">{c.reason}</p>
                </div>

                {c.status === "pending" ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void resolveCorrection(c.id, "approved")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[4px] bg-[#14212B] px-3 text-[12px] text-[#FFFFFF] font-medium"
                    >
                      <Check className="size-3.5 text-[#7DC4E4]" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => void resolveCorrection(c.id, "rejected")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[#9A6700]/40 px-3 text-[12px] text-[#9A6700] font-medium"
                    >
                      <X className="size-3.5" /> Reject
                    </button>
                  </div>
                ) : (
                  <span className="rounded-[4px] border border-[var(--hairline-strong)] px-2.5 py-1 text-[12px] font-medium">
                    {c.status}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <>
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-[260px]">
              <Search className="pointer-events-none absolute left-0 top-1/2 size-4 -translate-y-1/2 text-[var(--fg-muted)]" />
              <input
                value={query}
                onChange={(e) => {
                  captureFlip();
                  setQuery(e.target.value);
                }}
                placeholder="Search worker, barangay, dept…"
                className="tide-input h-10 w-full pl-6 text-[13px] text-[var(--fg)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", "present", "late", "overtime", "absent", "break", "on_leave"] as const).map(
                (key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      captureFlip();
                      setStatus(key);
                    }}
                    className={cn(
                      "rounded-[4px] border px-2.5 py-1 text-[11.5px] font-medium",
                      status === key
                        ? "border-[#14212B] bg-[#14212B] text-[#FFFFFF]"
                        : "border-[var(--hairline-strong)] text-[var(--fg-muted)]",
                    )}
                  >
                    {key === "all" ? "All" : STATUS_META[key].label}
                  </button>
                ),
              )}

              <div className="ml-2 inline-flex rounded-[4px] border border-[var(--hairline-strong)] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    captureFlip();
                    setView("table");
                  }}
                  aria-label="Table view"
                  className={cn("rounded-[4px] p-1.5", view === "table" && "bg-[#14212B] text-[#FFFFFF]")}
                >
                  <Rows3 className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    captureFlip();
                    setView("grid");
                  }}
                  aria-label="Grid view"
                  className={cn("rounded-[4px] p-1.5", view === "grid" && "bg-[#14212B] text-[#FFFFFF]")}
                >
                  <LayoutGrid className="size-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                captureFlip();
                setZone("all");
              }}
              className={cn(
                "rounded-[4px] border px-2.5 py-1 text-[11.5px] font-medium",
                zone === "all"
                  ? "border-[#0A5C8A] bg-[#0A5C8A] text-[#FFFFFF]"
                  : "border-[var(--hairline)] text-[var(--fg-muted)]",
              )}
            >
              All 6 zones
            </button>
            {data.zones.map((z) => (
              <button
                key={z.slug}
                type="button"
                onClick={() => {
                  captureFlip();
                  setZone(z.slug);
                }}
                className={cn(
                  "rounded-[4px] border px-2.5 py-1 text-[11.5px] font-medium",
                  zone === z.slug
                    ? "border-[#0A5C8A] bg-[#0A5C8A] text-[#FFFFFF]"
                    : "border-[var(--hairline)] text-[var(--fg-muted)]",
                )}
              >
                {ZONE_CODE[z.kind]} {z.kind}
              </button>
            ))}
          </div>

          {/* Roster Table or Grid */}
          <div ref={boardRef}>
            {view === "table" ? (
              <div className="surface-paper overflow-hidden rounded-[10px]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[920px] border-collapse text-left">
                    <thead className="border-b border-[var(--hairline)] bg-[var(--bg)]/60">
                      <tr>
                        {(
                          [
                            { key: "workerName" as SortKey, label: "Employee" },
                            { key: "zoneName" as SortKey, label: "Zone" },
                            { key: "clockInAt" as SortKey, label: "In / Out" },
                            { key: "hours" as SortKey, label: "Hours / Break" },
                            { key: "status" as SortKey, label: "Status" },
                          ]
                        ).map((col) => (
                          <th
                            key={col.key}
                            className="px-4 py-3 text-[11.5px] text-[var(--fg-muted)] font-medium"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                captureFlip();
                                setSort((prev) =>
                                  prev.key === col.key
                                    ? { key: col.key, dir: prev.dir === "asc" ? "desc" : "asc" }
                                    : { key: col.key, dir: "asc" },
                                );
                              }}
                              className="inline-flex items-center gap-1 hover:text-[var(--fg-heading)]"
                            >
                              {col.label}
                              <ArrowDown
                                className={cn(
                                  "size-3 transition-transform",
                                  sort.key === col.key ? "opacity-100" : "opacity-30",
                                  sort.key === col.key && sort.dir === "asc" && "rotate-180",
                                )}
                              />
                            </button>
                          </th>
                        ))}
                        <th className="px-4 py-3 text-[11.5px] text-[var(--fg-muted)] font-medium">
                          Recorded by
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--hairline)]">
                      {rows.map((row) => {
                        const meta = STATUS_META[row.status];
                        return (
                          <tr
                            key={row.id}
                            data-flip-id={`att-${row.id}`}
                            className="transition-colors hover:bg-[var(--bg)]/55"
                          >
                            <td className="px-4 py-3">
                              <Link
                                href={`/app/employees/${row.workerId}`}
                                className="flex items-center gap-2.5"
                              >
                                <span
                                  className="grid size-8 shrink-0 place-items-center rounded-[4px] font-display text-[11px] font-bold"
                                  style={avatarStyle(row.avatarHue)}
                                >
                                  {initials(row.workerName)}
                                </span>
                                <span>
                                  <span className="maskable block text-[13px] font-semibold text-[var(--fg-heading)] hover:text-[#0A5C8A]">
                                    {row.workerName}
                                  </span>
                                  <span className="maskable block font-mono text-[10px] text-[var(--fg-muted)]">
                                    {row.workerCode} · {row.department} · {row.barangay}
                                  </span>
                                </span>
                              </Link>
                            </td>
                            <td className="px-4 py-3 text-[12.5px] text-[var(--fg)]">
                              {row.zoneName}
                            </td>
                            <td className="px-4 py-3 font-mono text-[12px] tabular-nums">
                              {formatTime(row.clockInAt)} → {row.clockOutAt ? formatTime(row.clockOutAt) : "on shift"}
                            </td>
                            <td className="px-4 py-3 font-mono text-[12px] tabular-nums">
                              {row.hours.toFixed(2)}h
                              <span className="ml-1.5 text-[10.5px] text-[var(--fg-muted)]">
                                ({row.breakMinutes}m brk)
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <StatusPill className={meta.tone} dot={meta.dot}>
                                {meta.label}
                              </StatusPill>
                            </td>
                            <td className="px-4 py-3 text-[12.5px] text-[var(--fg-muted)]">
                              {row.note?.toLowerCase().includes("gate") ? "Gate scan" : row.method === "pin" ? "PIN" : row.method === "qr" || row.method === "rfid" ? "Badge scan" : "Supervisor"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {rows.map((row) => {
                  const meta = STATUS_META[row.status];
                  return (
                    <li key={row.id} data-flip-id={`att-${row.id}`}>
                      <Link
                        href={`/app/employees/${row.workerId}`}
                        className="surface-paper block rounded-[12px] p-4 transition-colors hover:border-[#0A5C8A]"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="grid size-10 shrink-0 place-items-center rounded-[4px] font-display text-[12px] font-bold"
                            style={avatarStyle(row.avatarHue)}
                          >
                            {initials(row.workerName)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="maskable truncate text-[13.5px] font-semibold text-[var(--fg-heading)]">
                              {row.workerName}
                            </p>
                            <p className="maskable truncate font-mono text-[10px] text-[var(--fg-muted)]">
                              {row.workerCode} · {row.zoneName}
                            </p>
                          </div>
                          <StatusPill className={meta.tone} dot={meta.dot}>
                            {meta.label}
                          </StatusPill>
                        </div>
                        <div className="mt-3 flex justify-between border-t border-[var(--hairline)] pt-2.5 font-mono text-[11px] text-[var(--fg-muted)]">
                          <span>In {formatTime(row.clockInAt)}</span>
                          <span>{row.hours.toFixed(2)}h · {row.method.toUpperCase()}</span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
