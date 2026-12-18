"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, History, Loader2 } from "lucide-react";
import { StatusPill } from "@/components/motion/Overlays";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils";

interface LogRow {
  id: number;
  workerId: number;
  workerName: string;
  workerCode: string;
  gateCode: string;
  direction: "entry" | "exit";
  credentialType: string;
  credentialValue: string;
  result: "allowed" | "denied" | "duplicate";
  reason: string;
  scannedAt: string;
}

const RESULT_FILTERS = ["all", "allowed", "denied", "duplicate"] as const;

function scanTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
}

export default function AccessLogsPanel() {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [filter, setFilter] = useState<(typeof RESULT_FILTERS)[number]>("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/access-logs?limit=300", { cache: "no-store" });
      const j = (await res.json()) as { logs: LogRow[] };
      setLogs(j.logs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const q = query.trim().toLowerCase();
  const rows = logs.filter((l) => {
    if (filter !== "all" && l.result !== filter) return false;
    if (!q) return true;
    return (
      l.workerName.toLowerCase().includes(q) ||
      l.workerCode.toLowerCase().includes(q) ||
      l.credentialValue.toLowerCase().includes(q) ||
      l.gateCode.toLowerCase().includes(q)
    );
  });

  const allowed = logs.filter((l) => l.result === "allowed").length;
  const denied = logs.filter((l) => l.result !== "allowed").length;

  return (
    <section className="surface-paper rounded-[14px] p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="tide-tag text-[#0B2A3A]">Records · Gate Access Log</span>
          <h3 className="mt-3 font-display text-[21px] font-semibold text-[var(--fg-heading)]">
            {logs.length} scans · {allowed} allowed · {denied} flagged
          </h3>
          <p className="mt-1.5 text-[13px] text-[var(--fg-muted)]">
            Every badge, RFID, barcode and plate scan at the resort gates.
          </p>
        </div>
        <History className="size-5 text-[#1F7A8C]" aria-hidden />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, code, credential or gate…"
          className="h-10 min-w-[220px] flex-1 rounded-xl border border-[var(--hairline-strong)] bg-white/60 px-3.5 text-[13px] outline-none transition focus:border-[#1F7A8C]"
        />
        <div className="flex gap-1.5">
          {RESULT_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full px-3 py-1.5 text-[11.5px] font-semibold capitalize transition-colors",
                filter === f
                  ? "bg-[#0B2A3A] text-[#F8F5EE]"
                  : "border border-[var(--hairline)] text-[var(--fg-muted)] hover:text-[var(--fg-heading)]",
              )}
            >
              {f}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--hairline)] px-3.5 text-[12px] font-semibold text-[var(--fg-muted)] transition hover:text-[var(--fg-heading)]"
        >
          {loading ? <Loader2 className="size-3.5 animate-spin" /> : null}
          Refresh
        </button>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-[var(--hairline-strong)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
              <th className="pb-2 pr-3">Time</th>
              <th className="pb-2 pr-3">Employee</th>
              <th className="pb-2 pr-3">Gate</th>
              <th className="pb-2 pr-3">Direction</th>
              <th className="pb-2 pr-3">Credential</th>
              <th className="pb-2 pr-3">Result</th>
              <th className="pb-2">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--hairline)]">
            {rows.map((l) => (
              <tr key={l.id} className="align-top">
                <td className="py-2.5 pr-3 font-mono text-[11px] text-[var(--fg-muted)]">
                  {scanTime(l.scannedAt)}
                  <span className="block">{formatDate(l.scannedAt)}</span>
                </td>
                <td className="py-2.5 pr-3">
                  <p className="font-semibold text-[var(--fg-heading)]">{l.workerName}</p>
                  <p className="font-mono text-[10.5px] text-[var(--fg-muted)]">{l.workerCode}</p>
                </td>
                <td className="py-2.5 pr-3 font-mono text-[11px]">{l.gateCode}</td>
                <td className="py-2.5 pr-3">
                  <span className="inline-flex items-center gap-1.5 font-medium capitalize">
                    {l.direction === "entry" ? (
                      <ArrowDownToLine className="size-3.5 text-emerald-600" />
                    ) : (
                      <ArrowUpFromLine className="size-3.5 text-amber-600" />
                    )}
                    {l.direction}
                  </span>
                </td>
                <td className="py-2.5 pr-3">
                  <p className="font-mono text-[11px]">{l.credentialValue}</p>
                  <p className="text-[10.5px] uppercase tracking-wide text-[var(--fg-muted)]">{l.credentialType}</p>
                </td>
                <td className="py-2.5 pr-3">
                  <StatusPill
                    className={cn(
                      l.result === "allowed"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : l.result === "duplicate"
                          ? "border-amber-300 bg-amber-50 text-amber-700"
                          : "border-rose-300 bg-rose-50 text-rose-700",
                    )}
                  >
                    {l.result}
                  </StatusPill>
                </td>
                <td className="py-2.5 text-[11.5px] text-[var(--fg-muted)]">{l.reason || "—"}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-[13px] text-[var(--fg-muted)]">
                  No scans match the current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
