"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Loader2, Printer } from "lucide-react";
import { cn } from "@/lib/utils";
import { reasonText } from "@/components/gate/ScanVerdict";

interface Stats {
  period: "today" | "7d" | "30d";
  totals: { scans: number; entries: number; exits: number; denied: number; duplicates: number };
  insideNow: number;
  registeredStaff: number;
  activeVehicles: number;
  hourly: { hour: number; entries: number; exits: number }[];
  daily: { date: string; entries: number; exits: number; denied: number }[];
  peakHour: { hour: number; scans: number } | null;
  byGate: { gateCode: string; allowed: number; denied: number }[];
  byCredential: { type: string; count: number }[];
  deniedReasons: { reason: string; count: number }[];
}

const PERIODS = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
] as const;

const ENTRY = "#0A5C8A";
const EXIT = "#7DC4E4";

function hourLabel(h: number) {
  const suffix = h < 12 ? "AM" : "PM";
  const v = h % 12 === 0 ? 12 : h % 12;
  return `${v} ${suffix}`;
}

function HourlyChart({ data }: { data: Stats["hourly"] }) {
  const max = Math.max(1, ...data.map((d) => d.entries + d.exits));
  const w = 720;
  const h = 200;
  const pad = { l: 32, r: 8, t: 10, b: 26 };
  const bw = (w - pad.l - pad.r) / 24;
  const y = (v: number) => pad.t + (h - pad.t - pad.b) * (1 - v / max);
  const ticks = [0, Math.round(max / 2), max];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Gate passes per hour, entries and exits stacked">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="var(--hairline)" />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize="9" fill="var(--fg-muted)">{t}</text>
        </g>
      ))}
      {data.map((d, i) => {
        const x = pad.l + i * bw + 2;
        const yE = y(d.entries);
        const yX = y(d.entries + d.exits);
        return (
          <g key={d.hour}>
            <title>{`${hourLabel(d.hour)}: ${d.entries} entries, ${d.exits} exits`}</title>
            <rect x={x} y={yE} width={bw - 4} height={h - pad.b - yE} fill={ENTRY} rx="1.5" />
            <rect x={x} y={yX} width={bw - 4} height={yE - yX} fill={EXIT} rx="1.5" />
            {d.hour % 3 === 0 ? (
              <text x={x + (bw - 4) / 2} y={h - 8} textAnchor="middle" fontSize="9" fill="var(--fg-muted)">{hourLabel(d.hour)}</text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

export default function GateReport() {
  const [period, setPeriod] = useState<Stats["period"]>("today");
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/gate/stats?period=${period}`, { cache: "no-store" });
      if (res.ok) setStats(await res.json());
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const exportCsv = () => {
    if (!stats) return;
    const rows = [
      ["Gate traffic report", PERIODS.find((p) => p.id === stats.period)?.label ?? ""],
      ["Generated", new Date().toLocaleString("en-PH")],
      [],
      ["Date", "Entries", "Exits", "Refused"],
      ...stats.daily.map((d) => [d.date, d.entries, d.exits, d.denied]),
      [],
      ["Hour", "Entries", "Exits"],
      ...stats.hourly.map((h) => [hourLabel(h.hour), h.entries, h.exits]),
      [],
      ["Gate", "Allowed", "Refused or duplicate"],
      ...stats.byGate.map((g) => [g.gateCode, g.allowed, g.denied]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = `gate-traffic-${stats.period}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <section className="surface-paper rounded-[10px] p-5 print:border-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--fg-heading)]">Gate traffic</h2>
          <p className="text-[13.5px] text-[var(--fg-muted)]">Entries and exits through GATE-01 and GATE-02, with the busiest hour.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <div className="flex rounded-md border border-[var(--hairline-strong)] p-0.5" role="tablist" aria-label="Period">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={period === p.id}
                onClick={() => setPeriod(p.id)}
                className={cn("rounded-[5px] px-3 py-1.5 text-[13px] font-semibold", period === p.id ? "bg-[#14212B] text-white" : "text-[var(--fg-muted)]")}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={exportCsv} disabled={!stats} className="btn btn-ghost h-9 text-[13px]">
            <Download className="size-4" aria-hidden /> CSV
          </button>
          <button type="button" onClick={() => window.print()} className="btn btn-ghost h-9 text-[13px]">
            <Printer className="size-4" aria-hidden /> Print
          </button>
        </div>
      </div>

      {!stats ? (
        <div className="py-12 text-center"><Loader2 className="mx-auto size-5 animate-spin" aria-label="Loading" /></div>
      ) : (
        <div className={cn("mt-5 space-y-6", loading && "opacity-60")}>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { k: "Total scans", v: stats.totals.scans },
              { k: "Entries", v: stats.totals.entries },
              { k: "Exits", v: stats.totals.exits },
              { k: "Refused", v: stats.totals.denied, warn: true },
              { k: "Busiest hour", v: stats.peakHour ? hourLabel(stats.peakHour.hour) : "—", sub: stats.peakHour ? `${stats.peakHour.scans} passes` : "No traffic" },
            ].map((x) => (
              <div key={x.k} className="rounded-md border border-[var(--hairline)] p-3">
                <dt className="text-[13px] text-[var(--fg-muted)]">{x.k}</dt>
                <dd className={cn("text-[24px] font-bold tabular-nums", x.warn && Number(x.v) > 0 ? "text-[#9B2A22]" : "text-[var(--fg-heading)]")}>{x.v}</dd>
                {"sub" in x && x.sub ? <dd className="text-[12.5px] text-[var(--fg-muted)]">{x.sub}</dd> : null}
              </div>
            ))}
          </dl>

          <div>
            <div className="mb-2 flex items-center gap-4 text-[12.5px] text-[var(--fg-muted)]">
              <span className="font-semibold text-[var(--fg-heading)]">Passes per hour</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: ENTRY }} />Entries</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: EXIT }} />Exits</span>
            </div>
            <HourlyChart data={stats.hourly} />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <div>
              <h3 className="text-[14px] font-semibold">By gate</h3>
              <table className="data-table mt-1">
                <thead><tr><th>Gate</th><th className="text-right">Allowed</th><th className="text-right">Refused</th></tr></thead>
                <tbody>
                  {stats.byGate.map((g) => (
                    <tr key={g.gateCode}>
                      <td className="font-mono text-[13px]">{g.gateCode}</td>
                      <td className="text-right tabular-nums">{g.allowed}</td>
                      <td className="text-right tabular-nums">{g.denied}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h3 className="text-[14px] font-semibold">How people passed</h3>
              <table className="data-table mt-1">
                <thead><tr><th>Credential</th><th className="text-right">Passes</th></tr></thead>
                <tbody>
                  {stats.byCredential.length === 0 ? <tr><td colSpan={2} className="text-[var(--fg-muted)]">No passes yet.</td></tr> : null}
                  {stats.byCredential.map((c) => (
                    <tr key={c.type}><td className="capitalize">{c.type === "qr" ? "QR badge" : c.type === "rfid" ? "RFID card" : c.type}</td><td className="text-right tabular-nums">{c.count}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h3 className="text-[14px] font-semibold">Why entries were refused</h3>
              <table className="data-table mt-1">
                <thead><tr><th>Reason</th><th className="text-right">Count</th></tr></thead>
                <tbody>
                  {stats.deniedReasons.length === 0 ? <tr><td colSpan={2} className="text-[var(--fg-muted)]">Nothing refused.</td></tr> : null}
                  {stats.deniedReasons.map((r) => (
                    <tr key={r.reason}><td>{reasonText(r.reason)}</td><td className="text-right tabular-nums">{r.count}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {stats.period !== "today" ? (
            <div>
              <h3 className="text-[14px] font-semibold">Day by day</h3>
              <div className="mt-1 overflow-x-auto">
                <table className="data-table">
                  <thead><tr><th>Date</th><th className="text-right">Entries</th><th className="text-right">Exits</th><th className="text-right">Refused</th></tr></thead>
                  <tbody>
                    {[...stats.daily].reverse().map((d) => (
                      <tr key={d.date}>
                        <td className="tabular-nums">{new Date(`${d.date}T00:00:00+08:00`).toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" })}</td>
                        <td className="text-right tabular-nums">{d.entries}</td>
                        <td className="text-right tabular-nums">{d.exits}</td>
                        <td className="text-right tabular-nums">{d.denied}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
