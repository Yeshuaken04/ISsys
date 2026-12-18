"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Download, Loader2, RefreshCw, Search, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useOptionalScanner } from "@/components/gate/ScannerProvider";
import { PlateBadge, reasonText } from "@/components/gate/ScanVerdict";

interface LogRow {
  id: number;
  workerId: number;
  workerName: string;
  workerCode: string;
  department: string;
  gateCode: string;
  direction: "entry" | "exit";
  credentialType: string;
  credentialValue: string;
  result: "allowed" | "denied" | "duplicate";
  reason: string;
  scannedAt: string;
  plateNumber: string | null;
  vehicleType: string | null;
  source?: string;
}

type Mode = "all" | "entry" | "exit";
type ResultFilter = "all" | "allowed" | "flagged";
type Range = "today" | "7d" | "30d" | "all";

const MODES: { id: Mode; label: string }[] = [
  { id: "all", label: "All logs" },
  { id: "entry", label: "Entry logs" },
  { id: "exit", label: "Exit logs" },
];

function when(iso: string) {
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString("en-PH", { month: "short", day: "numeric" }),
    time: d.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", second: "2-digit" }),
  };
}

function csvCell(v: unknown) {
  const s = String(v ?? "");
  // Neutralise spreadsheet formulas and quote everything.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export default function AccessLogsPanel({ canDelete }: { canDelete: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const scanner = useOptionalScanner();
  const initialMode = (params.get("mode") as Mode) ?? "all";
  const [mode, setMode] = useState<Mode>(MODES.some((m) => m.id === initialMode) ? initialMode : "all");
  const [result, setResult] = useState<ResultFilter>("all");
  const [range, setRange] = useState<Range>("today");
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState({ allowed: 0, flagged: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const reqId = useRef(0);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(query.trim()), 250);
    return () => window.clearTimeout(t);
  }, [query]);

  const buildQs = useCallback(
    (extra: Record<string, string> = {}) => {
      const qs = new URLSearchParams({ limit: "500", range, ...extra });
      if (mode !== "all") qs.set("direction", mode);
      if (debounced) qs.set("q", debounced);
      return qs;
    },
    [mode, range, debounced],
  );

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const qs = buildQs();
      if (result !== "all") qs.set("result", result);
      const [rows, allowed, flagged] = await Promise.all([
        fetch(`/api/access-logs?${qs}`, { cache: "no-store" }).then((r) => r.json()),
        fetch(`/api/access-logs?${buildQs({ result: "allowed", limit: "1" })}`, { cache: "no-store" }).then((r) => r.json()),
        fetch(`/api/access-logs?${buildQs({ result: "flagged", limit: "1" })}`, { cache: "no-store" }).then((r) => r.json()),
      ]);
      if (id !== reqId.current) return;
      if (!rows.logs) throw new Error(rows.message ?? "Couldn't load the logs.");
      setLogs(rows.logs);
      setTotal(rows.total);
      setSummary({ allowed: allowed.total ?? 0, flagged: flagged.total ?? 0 });
    } catch (e) {
      if (id === reqId.current) setError(e instanceof Error ? e.message : "Couldn't load the logs.");
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [buildQs, result]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  // New scans anywhere in the app refresh this list.
  useEffect(() => scanner?.subscribe(() => void load()), [scanner, load]);

  const switchMode = (m: Mode) => {
    setMode(m);
    const sp = new URLSearchParams(params.toString());
    if (m === "all") sp.delete("mode");
    else sp.set("mode", m);
    router.replace(`/app/access-logs${sp.size ? `?${sp}` : ""}`, { scroll: false });
  };

  const exportCsv = () => {
    const header = ["Date", "Time", "Direction", "Gate", "Result", "Reason", "Employee", "Code", "Department", "Plate", "Credential type", "Credential", "Source"];
    const lines = logs.map((l) => {
      const w = when(l.scannedAt);
      return [w.date, w.time, l.direction, l.gateCode, l.result, l.reason, l.workerName, l.workerCode, l.department, l.plateNumber ?? "", l.credentialType, l.credentialValue, l.source ?? ""].map(csvCell).join(",");
    });
    const blob = new Blob(["\uFEFF" + [header.map(csvCell).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `access-logs-${mode}-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const remove = async (id: number) => {
    if (!window.confirm("Delete this log entry? This can't be undone.")) return;
    const res = await fetch(`/api/access-logs?id=${id}`, { method: "DELETE" });
    const j = (await res.json()) as { message?: string };
    setNotice(j.message ?? null);
    void load();
  };

  const clearAll = async () => {
    if (!window.confirm("Delete every access log entry? This can't be undone and is recorded in the audit log.")) return;
    const res = await fetch("/api/access-logs?all=true", { method: "DELETE" });
    const j = (await res.json()) as { message?: string };
    setNotice(j.message ?? null);
    void load();
  };

  const kpis = useMemo(() => {
    if (mode === "entry")
      return [
        { label: "Entries allowed", value: summary.allowed, hint: "Inbound passes" },
        { label: "Entries refused", value: summary.flagged, hint: "Unregistered or blocked", warn: true },
      ];
    if (mode === "exit")
      return [
        { label: "Exits recorded", value: summary.allowed, hint: "Outbound passes" },
        { label: "Flagged exits", value: summary.flagged, hint: "Duplicates or refused", warn: true },
      ];
    return [
      { label: "Allowed", value: summary.allowed, hint: "Barrier opened" },
      { label: "Flagged", value: summary.flagged, hint: "Refused or duplicate", warn: true },
    ];
  }, [mode, summary]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] p-0.5" role="tablist" aria-label="Log view">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => switchMode(m.id)}
              className={cn(
                "rounded-[5px] px-4 py-2 text-[13.5px] font-semibold",
                mode === m.id ? "bg-[#14212B] text-white" : "text-[var(--fg-muted)] hover:text-[var(--fg-heading)]",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void load()} className="btn btn-ghost h-9 text-[13px]">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} aria-hidden /> Refresh
          </button>
          <button type="button" onClick={exportCsv} disabled={logs.length === 0} className="btn btn-ghost h-9 text-[13px]">
            <Download className="size-4" aria-hidden /> Export CSV
          </button>
          {canDelete ? (
            <button type="button" onClick={() => void clearAll()} className="btn h-9 border border-[#C8372D]/40 text-[13px] text-[#9B2A22] hover:bg-[#C8372D]/8">
              <Trash2 className="size-4" aria-hidden /> Clear all logs
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {kpis.map((k) => (
          <div key={k.label} className="surface-paper rounded-[10px] p-4">
            <p className="text-[13px] text-[var(--fg-muted)]">{k.label}</p>
            <p className={cn("mt-1 text-[28px] font-bold tabular-nums", k.warn && k.value > 0 ? "text-[#9B2A22]" : "text-[var(--fg-heading)]")}>
              {k.value}
            </p>
            <p className="text-[12.5px] text-[var(--fg-muted)]">{k.hint}</p>
          </div>
        ))}
        <div className="surface-paper rounded-[10px] p-4">
          <p className="text-[13px] text-[var(--fg-muted)]">Matching rows</p>
          <p className="mt-1 text-[28px] font-bold tabular-nums text-[var(--fg-heading)]">{total}</p>
          <p className="text-[12.5px] text-[var(--fg-muted)]">{total > logs.length ? `Showing newest ${logs.length}` : "All shown"}</p>
        </div>
      </div>

      <section className="surface-paper rounded-[10px]">
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--hairline)] p-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--fg-muted)]" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, employee code, plate or department"
              className="field h-10 pl-9"
              aria-label="Search logs"
            />
          </div>
          <select value={result} onChange={(e) => setResult(e.target.value as ResultFilter)} className="field h-10 w-auto" aria-label="Result">
            <option value="all">All results</option>
            <option value="allowed">Allowed only</option>
            <option value="flagged">Refused or duplicate</option>
          </select>
          <select value={range} onChange={(e) => setRange(e.target.value as Range)} className="field h-10 w-auto" aria-label="Date range">
            <option value="today">Today</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="all">All time</option>
          </select>
        </div>

        {notice ? <p className="border-b border-[var(--hairline)] px-4 py-2 text-[13px] text-[#146B43]">{notice}</p> : null}
        {error ? <p className="px-4 py-6 text-center text-[14px] text-[#9B2A22]">{error}</p> : null}

        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Employee</th>
                <th>Vehicle</th>
                <th>Gate</th>
                <th>Result</th>
                <th>Credential</th>
                {canDelete ? <th className="w-10"><span className="sr-only">Actions</span></th> : null}
              </tr>
            </thead>
            <tbody>
              {loading && logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[var(--fg-muted)]">
                    <Loader2 className="mx-auto size-5 animate-spin" aria-label="Loading" />
                  </td>
                </tr>
              ) : null}
              {!loading && logs.length === 0 && !error ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[var(--fg-muted)]">
                    No scans match these filters. Try a wider date range.
                  </td>
                </tr>
              ) : null}
              {logs.map((l) => {
                const w = when(l.scannedAt);
                return (
                  <tr key={l.id}>
                    <td className="whitespace-nowrap">
                      <span className="block tabular-nums font-medium">{w.time}</span>
                      <span className="block text-[12px] text-[var(--fg-muted)]">{w.date}</span>
                    </td>
                    <td>
                      <span className="block font-semibold maskable">{l.workerName}</span>
                      <span className="block text-[12px] text-[var(--fg-muted)]">
                        <span className="font-mono">{l.workerCode}</span>
                        {l.department ? ` · ${l.department}` : ""}
                      </span>
                    </td>
                    <td>
                      {l.plateNumber ? (
                        <span className="inline-flex flex-col gap-0.5">
                          <PlateBadge plate={l.plateNumber} className="text-[12px]" />
                          {l.vehicleType ? <span className="text-[12px] capitalize text-[var(--fg-muted)]">{l.vehicleType.replace("_", " ")}</span> : null}
                        </span>
                      ) : (
                        <span className="text-[var(--fg-muted)]">Walk-in</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      <span className="block font-mono text-[12.5px]">{l.gateCode}</span>
                      <span className="block text-[12px] capitalize text-[var(--fg-muted)]">{l.direction}</span>
                    </td>
                    <td>
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold",
                          l.result === "allowed"
                            ? "bg-[#1E8E5A]/12 text-[#146B43]"
                            : l.result === "duplicate"
                              ? "bg-[#F0B323]/20 text-[#7A5200]"
                              : "bg-[#C8372D]/12 text-[#9B2A22]",
                        )}
                      >
                        {l.result === "allowed" ? "Allowed" : l.result === "duplicate" ? "Duplicate" : "Refused"}
                      </span>
                      {l.result !== "allowed" && l.reason ? (
                        <span className="mt-0.5 block text-[12px] text-[var(--fg-muted)]">{reasonText(l.reason)}</span>
                      ) : null}
                    </td>
                    <td>
                      <span className="block font-mono text-[12.5px]">{l.credentialValue}</span>
                      <span className="block text-[12px] text-[var(--fg-muted)]">{l.credentialType}{l.source ? ` · ${l.source.replace("_", " ")}` : ""}</span>
                    </td>
                    {canDelete ? (
                      <td>
                        <button
                          type="button"
                          onClick={() => void remove(l.id)}
                          className="grid size-8 place-items-center rounded-md text-[var(--fg-muted)] hover:bg-[#C8372D]/10 hover:text-[#9B2A22]"
                          aria-label={`Delete log ${l.id}`}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
