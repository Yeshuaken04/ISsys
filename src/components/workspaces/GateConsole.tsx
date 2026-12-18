"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Loader2,
  Nfc,
  ScanLine,
  UserCheck,
  UserX,
} from "lucide-react";
import { StatusPill } from "@/components/motion/Overlays";
import { useToast } from "@/components/motion/Toast";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils";

interface ScanResult {
  ok: boolean;
  allowed: boolean;
  action: string;
  result: string;
  reason: string;
  direction?: "entry" | "exit";
  gateCode?: string;
  worker?: { id: number; code: string; fullName: string; role: string };
  vehicle?: { id: number; plateNumber: string; vehicleType: string };
  message: string;
}

interface LogRow {
  id: number;
  workerId: number;
  workerName: string;
  workerCode: string;
  gateCode: string;
  direction: "entry" | "exit";
  credentialType: string;
  credentialValue: string;
  result: string;
  reason: string;
  scannedAt: string;
}

interface PresenceRow {
  workerId: number;
  workerName: string;
  workerCode: string;
  zoneSlug: string;
  role: string;
  status: "inside" | "outside";
  lastScanAt: string | null;
  lastDirection: "entry" | "exit" | null;
}

const QUICK_SCANS = [
  { label: "Badge AV-1001", credential: "IS:AV-1001:Mang Berto" },
  { label: "Badge AV-1003", credential: "AV-1003" },
  { label: "Plate NCR-4821", credential: "NCR-4821" },
  { label: "RFID tag", credential: "RFID-AV-1007" },
];

export default function GateConsole() {
  const toast = useToast();
  const [credential, setCredential] = useState("");
  const [direction, setDirection] = useState<"auto" | "entry" | "exit">("auto");
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<ScanResult | null>(null);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [presence, setPresence] = useState<PresenceRow[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    const [logsRes, presenceRes] = await Promise.all([
      fetch("/api/access-logs?limit=25", { cache: "no-store" }),
      fetch("/api/gate/presence", { cache: "no-store" }),
    ]);
    if (logsRes.ok) {
      const j = (await logsRes.json()) as { logs: LogRow[] };
      setLogs(j.logs);
    }
    if (presenceRes.ok) {
      const j = (await presenceRes.json()) as { presence: PresenceRow[] };
      setPresence(j.presence);
    }
  }, []);

  useEffect(() => {
    void refresh();
    inputRef.current?.focus();
  }, [refresh]);

  const scan = async (raw?: string) => {
    const value = (raw ?? credential).trim();
    if (!value || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/gate/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: value, direction, source: "manual" }),
      });
      const json = (await res.json()) as ScanResult;
      setLastResult(json);
      toast.push({
        title: json.allowed ? "Gate OPEN" : json.result === "duplicate" ? "Duplicate scan" : "Access denied",
        description: json.message,
        tone: json.allowed ? "success" : "warning",
      });
      if (raw) setCredential("");
      await refresh();
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  };

  const insideCount = presence.filter((p) => p.status === "inside").length;

  return (
    <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
      {/* Scan console */}
      <section className="surface-paper rounded-[14px] p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="tide-tag text-[#0B2A3A]">Gate 01 · Live Scanner</span>
            <h3 className="mt-3 font-display text-[21px] font-semibold text-[var(--fg-heading)]">
              Employee gate pass
            </h3>
            <p className="mt-1.5 text-[13px] text-[var(--fg-muted)]">
              Scan a badge QR, RFID tag, barcode or vehicle plate. Direction flips
              automatically — first scan is entry, next is exit.
            </p>
          </div>
          <ScanLine className="size-5 text-[#1F7A8C]" aria-hidden />
        </div>

        {/* Direction toggle */}
        <div className="mt-5 flex gap-1.5 rounded-2xl border border-[var(--hairline)] p-1.5">
          {(["auto", "entry", "exit"] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDirection(d)}
              className={cn(
                "flex-1 rounded-xl px-3 py-2 text-[12.5px] font-semibold capitalize transition-colors",
                direction === d
                  ? "bg-[#0B2A3A] text-[#F8F5EE]"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg-heading)]",
              )}
            >
              {d === "auto" ? "Auto in/out" : d}
            </button>
          ))}
        </div>

        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void scan();
          }}
        >
          <input
            ref={inputRef}
            value={credential}
            onChange={(e) => setCredential(e.target.value)}
            placeholder="Scan or type credential — AV-1001, RFID-…, NCR-4821…"
            className="h-12 flex-1 rounded-xl border border-[var(--hairline-strong)] bg-white/60 px-4 font-mono text-[13px] outline-none transition focus:border-[#1F7A8C]"
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={busy || !credential.trim()}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#0B2A3A] px-5 text-[13px] font-semibold text-[#F8F5EE] transition hover:bg-[#104254] disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Nfc className="size-4" />}
            Scan
          </button>
        </form>

        {/* Quick scans */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {QUICK_SCANS.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => void scan(q.credential)}
              disabled={busy}
              className="rounded-full border border-[var(--hairline)] px-3 py-1.5 text-[11.5px] font-medium text-[var(--fg-muted)] transition hover:border-[#1F7A8C] hover:text-[#0B2A3A] disabled:opacity-50"
            >
              {q.label}
            </button>
          ))}
        </div>

        {/* Last result */}
        {lastResult && (
          <div
            className={cn(
              "mt-5 rounded-2xl border p-4",
              lastResult.allowed
                ? "border-emerald-300/60 bg-emerald-50/70"
                : "border-rose-300/60 bg-rose-50/70",
            )}
          >
            <div className="flex items-center gap-3">
              {lastResult.allowed ? (
                lastResult.direction === "entry" ? (
                  <ArrowDownToLine className="size-6 text-emerald-600" />
                ) : (
                  <ArrowUpFromLine className="size-6 text-emerald-600" />
                )
              ) : (
                <UserX className="size-6 text-rose-500" />
              )}
              <div>
                <p className="font-display text-[16px] font-semibold text-[var(--fg-heading)]">
                  {lastResult.worker?.fullName ?? "Unknown credential"}
                </p>
                <p className="text-[12.5px] text-[var(--fg-muted)]">
                  {lastResult.gateCode} · {lastResult.direction ?? "—"} · {lastResult.reason}
                  {lastResult.vehicle ? ` · ${lastResult.vehicle.plateNumber}` : ""}
                </p>
              </div>
              <StatusPill
                className={cn(
                  "ml-auto",
                  lastResult.allowed
                    ? "border-emerald-300 bg-emerald-100 text-emerald-800"
                    : "border-rose-300 bg-rose-100 text-rose-800",
                )}
              >
                {lastResult.action}
              </StatusPill>
            </div>
            <p className="mt-2 text-[13px] font-medium text-[var(--fg-heading)]">{lastResult.message}</p>
          </div>
        )}

        {/* Recent scans */}
        <h4 className="mt-6 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">
          Recent scans
        </h4>
        <ul className="mt-2 max-h-64 divide-y divide-[var(--hairline)] overflow-y-auto">
          {logs.slice(0, 12).map((l) => (
            <li key={l.id} className="flex items-center gap-3 py-2 text-[12.5px]">
              {l.direction === "entry" ? (
                <ArrowDownToLine className="size-3.5 shrink-0 text-emerald-600" />
              ) : (
                <ArrowUpFromLine className="size-3.5 shrink-0 text-amber-600" />
              )}
              <span className="font-medium text-[var(--fg-heading)]">{l.workerName}</span>
              <span className="font-mono text-[10.5px] text-[var(--fg-muted)]">{l.workerCode}</span>
              <span className="ml-auto font-mono text-[10.5px] text-[var(--fg-muted)]">
                {l.gateCode} · {formatDate(l.scannedAt)}
              </span>
              <StatusPill
                className={cn(
                  l.result === "allowed"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                    : "border-rose-300 bg-rose-50 text-rose-700",
                )}
              >
                {l.result}
              </StatusPill>
            </li>
          ))}
          {logs.length === 0 && (
            <li className="py-4 text-center text-[12.5px] text-[var(--fg-muted)]">No scans yet.</li>
          )}
        </ul>
      </section>

      {/* Presence board */}
      <section className="surface-paper rounded-[14px] p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="tide-tag text-[#0B2A3A]">Gate 02 · On-site presence</span>
            <h3 className="mt-3 font-display text-[21px] font-semibold text-[var(--fg-heading)]">
              {insideCount} inside · {presence.length - insideCount} outside
            </h3>
            <p className="mt-1.5 text-[13px] text-[var(--fg-muted)]">
              Live entry/exit state derived from the access log.
            </p>
          </div>
          <UserCheck className="size-5 text-[#1F7A8C]" aria-hidden />
        </div>

        <ul className="mt-5 max-h-[28rem] divide-y divide-[var(--hairline)] overflow-y-auto">
          {presence.map((p) => (
            <li key={p.workerId} className="flex items-center gap-3 py-2.5">
              <span
                className={cn(
                  "size-2.5 shrink-0 rounded-full",
                  p.status === "inside" ? "bg-emerald-500" : "bg-[var(--fg-muted)]/40",
                )}
                aria-hidden
              />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-[var(--fg-heading)]">{p.workerName}</p>
                <p className="font-mono text-[10.5px] text-[var(--fg-muted)]">
                  {p.workerCode} · {p.role}
                </p>
              </div>
              <span className="ml-auto text-right">
                <StatusPill
                  className={cn(
                    p.status === "inside"
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : "border-sand-300 bg-sand-100 text-sand-600",
                  )}
                >
                  {p.status}
                </StatusPill>
                {p.lastScanAt && (
                  <p className="mt-1 font-mono text-[9.5px] text-[var(--fg-muted)]">
                    {formatDate(p.lastScanAt)}
                  </p>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
