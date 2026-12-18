"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CloudRain,
  RefreshCw,
  Scale,
  Waves,
} from "lucide-react";
import { TideDivider, TideMark } from "@/components/motion/TideLine";
import { StatusPill } from "@/components/motion/Overlays";
import { useLiveOverview } from "@/lib/use-live";
import { useToast } from "@/components/motion/Toast";
import {
  STATUS_META,
  ZONE_CODE,
  avatarStyle,
  cn,
  formatTime,
  initials,
  peso,
  relativeTime,
} from "@/lib/utils";
import type { OverviewPayload } from "@/lib/types";

export default function AdminDashboard({ initial }: { initial: OverviewPayload }) {
  const { data, refresh, refreshing, lastSync } = useLiveOverview(initial);
  const toast = useToast();
  const [optimizing, setOptimizing] = useState(false);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const { stats, fairness, zones, trend30d, attendance } = data;

  const runRebalance = async () => {
    setOptimizing(true);
    try {
      const res = await fetch("/api/shifts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "optimize" }),
      });
      const json = (await res.json()) as { ok: boolean; message: string };
      toast.push({
        title: json.ok ? "Fairness rebalanced · Walang naiiwan!" : "Roster unchanged",
        description: json.message,
        tone: json.ok ? "success" : "warning",
      });
      await refresh();
    } catch {
      toast.push({ title: "Could not reach optimizer", tone: "warning" });
    } finally {
      setOptimizing(false);
    }
  };

  const kpis = [
    {
      label: "On Duty Now",
      value: String(stats.onSite),
      sub: `${stats.onBreak} on break · ${stats.scheduled} rostered`,
      badge: "● LIVE",
      accent: "text-[#14473A] dark:text-[#7FC8B5]",
    },
    {
      label: "Late (>10m grace)",
      value: String(stats.late),
      sub: `${stats.punctualityRate}% team punctuality`,
      badge: "▲ GRACE",
      accent: "text-[#C73E20] dark:text-[#FF967D]",
    },
    {
      label: "Absent (>60m)",
      value: String(stats.absent),
      sub: `${stats.onLeave} on approved leave`,
      badge: "■ ALERT",
      accent: "text-[#C73E20] dark:text-[#FF967D]",
    },
    {
      label: "Verified Day Pay",
      value: peso(stats.incomeSecured, true),
      sub: `${stats.hoursTracked}h logged · ${stats.localHirePct}% Brgy. Look`,
      badge: "◆ PAYROLL",
      accent: "text-[var(--fg-heading)]",
    },
  ];

  const recentFeed = useMemo(() => attendance.slice(0, 6), [attendance]);
  const maxTrend = useMemo(
    () => Math.max(...trend30d.map((d) => d.present + d.late + d.absent), 40),
    [trend30d],
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Header strip */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1F7A8C]">
            AVEN · Baybayin Cove Resort · {data.location}
          </p>
          <h2 className="mt-1 font-display text-[clamp(1.65rem,3vw,2.25rem)] font-semibold tracking-tight text-[var(--fg-heading)]">
            Attendance &amp; Workload Fairness Ledger
          </h2>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
            Synced {relativeTime(lastSync)}
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex h-9 items-center gap-2 rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fg)] transition-colors hover:border-[#1F7A8C]"
          >
            <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} strokeWidth={1.7} />
            Refresh
          </button>
        </div>
      </div>

      {/* 4 Functional KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="surface-paper rounded-[12px] p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">
                {kpi.label}
              </p>
              <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                {kpi.badge}
              </span>
            </div>
            <p className={cn("editorial-numeral mt-2.5 text-[32px] font-semibold", kpi.accent)}>
              {kpi.value}
            </p>
            <p className="mt-2 text-[12px] text-[var(--fg-muted)]">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Main Row: 30-Day Attendance Trend + Signature Moment #7 Fairness Gauge */}
      <div className="grid gap-6 xl:grid-cols-12">
        <section className="surface-paper rounded-[14px] p-5 sm:p-6 xl:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-[17px] font-semibold text-[var(--fg-heading)]">
                30-Day Attendance Trend
              </h3>
              <p className="mt-0.5 text-[12.5px] text-[var(--fg-muted)]">
                Notice Monday &amp; rainy-day late spikes and weekend Hapunan Rush OT.
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
              <span className="flex items-center gap-1">
                <span className="size-2 bg-[#1F7A8C]" /> On Duty
              </span>
              <span className="flex items-center gap-1">
                <span className="size-2 bg-[#FF6B4A]" /> Late
              </span>
              <span className="flex items-center gap-1">
                <span className="size-2 bg-[#0B2A3A]" /> Absent
              </span>
            </div>
          </div>

          <div className="relative mt-6 flex h-[196px] items-end gap-[3px] border-b border-[var(--hairline)] pb-1">
            {trend30d.map((pt, i) => {
              const pH = (pt.present / maxTrend) * 100;
              const lH = (pt.late / maxTrend) * 100;
              const aH = (pt.absent / maxTrend) * 100;
              return (
                <div
                  key={pt.date}
                  onPointerEnter={() => setHoveredDay(i)}
                  onPointerLeave={() => setHoveredDay(null)}
                  className="group relative flex h-full flex-1 flex-col justify-end"
                >
                  <div className="flex h-full flex-col justify-end gap-[1px]">
                    <div
                      className="w-full rounded-t-[1px] bg-[#0B2A3A] dark:bg-[#EFE3CC]/70"
                      style={{ height: `${aH}%` }}
                    />
                    <div
                      className="w-full bg-[#FF6B4A]"
                      style={{ height: `${lH}%` }}
                    />
                    <div
                      className="w-full bg-[#1F7A8C]"
                      style={{ height: `${pH}%` }}
                    />
                  </div>
                  {hoveredDay === i ? (
                    <div className="pointer-events-none absolute -top-14 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-[4px] bg-[#0B2A3A] px-2.5 py-1.5 font-mono text-[10px] text-[#F8F5EE] shadow-tide">
                      <span className="font-bold">{pt.day}</span>
                      {pt.weather === "rain" ? " · Rain" : ""}
                      <br />
                      {pt.present} on duty · {pt.late} late · {pt.overtime} OT
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
            <span>{trend30d[0]?.day}</span>
            <span className="inline-flex items-center gap-1">
              <CloudRain className="size-3 text-[#1F7A8C]" aria-hidden />
              {trend30d.filter((d) => d.weather === "rain").length} rainy days in 30d
            </span>
            <span>{trend30d[trend30d.length - 1]?.day}</span>
          </div>
        </section>

        {/* Signature Moment #7: Live Fairness Gauge & Rebalance */}
        <section className="surface-paper flex flex-col justify-between rounded-[14px] p-5 sm:p-6 xl:col-span-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1F7A8C]">
                  Workload Fairness Engine (50/20/20/10)
                </p>
                <h3 className="mt-1 font-display text-[17px] font-semibold text-[var(--fg-heading)]">
                  Team Fairness Gauge
                </h3>
              </div>
              <Scale className="size-4 text-[#1F7A8C]" strokeWidth={1.7} aria-hidden />
            </div>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="editorial-numeral text-[46px] font-semibold text-[var(--fg-heading)]">
                {fairness.index}
              </span>
              <span className="font-mono text-[12px] text-[var(--fg-muted)]">
                / 100 · spread σ {fairness.spread}h · {fairness.overtimeWorkers} OT risk
              </span>
            </div>

            {/* Per-zone tide distribution */}
            <ul className="mt-5 space-y-3">
              {fairness.distribution.map((row) => {
                const pct = Math.min(100, (row.hours / 12) * 100);
                const over = row.hours > row.target + 0.5;
                return (
                  <li key={row.label}>
                    <div className="flex justify-between font-mono text-[11px]">
                      <span className="font-medium text-[var(--fg)]">{row.label}</span>
                      <span className={over ? "font-bold text-[#C73E20]" : "text-[#1F7A8C]"}>
                        {row.hours}h avg / {row.target}h
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-[2px] bg-[var(--surface-muted)]">
                      <motion.div
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.24 }}
                        className={cn("h-full", over ? "bg-[#FF6B4A]" : "bg-[#1F7A8C]")}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Concrete swap suggestion */}
            {fairness.suggestions.length > 0 ? (
              <div className="mt-5 rounded-[8px] border border-[#C73E20]/30 bg-[#FF6B4A]/10 p-3.5">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#9E2E16] dark:text-[#FFC1B3]">
                  Recommended Swap
                </p>
                <p className="mt-1 text-[13px] font-medium text-[var(--fg-heading)]">
                  {fairness.suggestions[0].label}
                </p>
              </div>
            ) : (
              <div className="mt-5 rounded-[8px] border border-[#2A7A68]/30 bg-[#7FC8B5]/18 p-3.5">
                <p className="text-[12.5px] font-medium text-[#14473A] dark:text-[#B2E2D5]">
                  All 6 AVEN zones are balanced — no worker carries excess relief hours.
                </p>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[var(--hairline)] pt-4">
            <button
              type="button"
              onClick={() => void runRebalance()}
              disabled={optimizing}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#FF6B4A] px-4 text-[12.5px] font-bold text-[#0B2A3A] transition-transform duration-120 hover:scale-[1.02] disabled:opacity-55"
            >
              <Waves className={cn("size-4", optimizing && "animate-spin")} aria-hidden />
              {optimizing ? "Rebalancing…" : "One-Click Rebalance"}
            </button>
            <Link
              href="/app/schedule"
              className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[#1F7A8C] underline underline-offset-4"
            >
              Inspect Schedule <ArrowUpRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </section>
      </div>

      <TideDivider stroke="#1F7A8C" opacity={0.28} />

      {/* Bottom Row: 6-Zone Coverage Board + Live Punch Ledger */}
      <div className="grid gap-6 xl:grid-cols-12">
        <section className="surface-paper rounded-[14px] p-5 sm:p-6 xl:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-[17px] font-semibold text-[var(--fg-heading)]">
                6-Zone Cove Coverage
              </h3>
              <p className="mt-0.5 text-[12px] text-[var(--fg-muted)]">
                Live headcount across Beach, Pool, Kitchen, Rooms, Boats &amp; Gate.
              </p>
            </div>
            <Link
              href="/app/monitoring"
              className="inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#1F7A8C]"
            >
              3D Map <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {zones.map((z) => {
              const pct = Math.min(100, Math.round((z.onDuty / Math.max(1, z.capacity)) * 100));
              return (
                <Link
                  key={z.slug}
                  href="/app/monitoring"
                  className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/55 p-3.5 transition-colors hover:border-[#1F7A8C]"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                    <span>{ZONE_CODE[z.kind]} · {z.kind}</span>
                    <span>{pct}%</span>
                  </div>
                  <p className="mt-1 font-display text-[15px] font-semibold text-[var(--fg-heading)]">
                    {z.name}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] text-[var(--fg)]">
                    <span>
                      <strong>{z.onDuty}</strong>/{z.capacity} duty
                    </span>
                    <span className="text-[var(--fg-muted)]">
                      {z.onBreak ?? 0} brk · {z.lateCount ?? 0} late
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="surface-paper rounded-[14px] p-5 sm:p-6 xl:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-[17px] font-semibold text-[var(--fg-heading)]">
                Live Attendance Ledger
              </h3>
              <TideMark className="mt-1 w-10" color="#1F7A8C" />
            </div>
            <Link
              href="/app/attendance"
              className="inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#1F7A8C]"
            >
              Full log <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          <ul className="mt-4 divide-y divide-[var(--hairline)]">
            {recentFeed.map((row) => {
              const meta = STATUS_META[row.status];
              return (
                <li key={row.id} className="flex items-center gap-3 py-3">
                  <span
                    className="grid size-9 shrink-0 place-items-center rounded-[4px] font-display text-[12px] font-bold"
                    style={avatarStyle(row.avatarHue)}
                    aria-hidden
                  >
                    {initials(row.workerName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/app/employees/${row.workerId}`}
                      className="block truncate text-[13px] font-semibold text-[var(--fg-heading)] hover:text-[#1F7A8C]"
                    >
                      {row.workerName}
                    </Link>
                    <p className="truncate font-mono text-[10.5px] text-[var(--fg-muted)]">
                      {row.zoneName} · {formatTime(row.clockInAt)} · {row.method.toUpperCase()}
                    </p>
                  </div>
                  <StatusPill className={meta.tone} dot={meta.dot}>
                    {meta.label}
                  </StatusPill>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
