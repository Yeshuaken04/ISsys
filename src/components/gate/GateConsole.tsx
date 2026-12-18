"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DoorClosed, DoorOpen, Loader2, LockOpen, ScanLine, Search, X } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { useScanner, type ScanOutcome } from "./ScannerProvider";
import CameraScanner from "./CameraScanner";
import { PlateBadge, reasonText, VerdictIcon, verdictTitle, verdictTone } from "./ScanVerdict";

interface GateStatus {
  gateCode: string;
  name: string;
  direction: "entry" | "exit";
  state: "closed" | "open" | "held_open";
  lastEvent: string | null;
  lastEventAt: string | null;
  deviceSeenAt: string | null;
}

interface GateAction {
  id: number;
  gateCode: string;
  action: "open" | "hold_open" | "close";
  reason: string;
  actor: string;
  createdAt: string;
}

interface PresenceRow {
  workerId: number;
  workerName: string;
  workerCode: string;
  role: string;
  department: string;
  status: "inside" | "outside";
  lastScanAt: string | null;
}

const TONE_CLASSES = {
  allow: { panel: "border-[#1E8E5A] bg-[#1E8E5A]/8", text: "text-[#146B43]", chip: "bg-[#1E8E5A] text-white" },
  deny: { panel: "border-[#C8372D] bg-[#C8372D]/8", text: "text-[#9B2A22]", chip: "bg-[#C8372D] text-white" },
  hold: { panel: "border-[#F0B323] bg-[#F0B323]/12", text: "text-[#7A5200]", chip: "bg-[#F0B323] text-[#14212B]" },
};

function timeOf(iso: string | number | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", second: "2-digit" });
}

const STATE_LABEL = { closed: "Closed", open: "Open", held_open: "Held open" };

export default function GateConsole({
  canOverride,
  demoCredentials,
}: {
  canOverride: boolean;
  demoCredentials: { label: string; value: string }[];
}) {
  const scanner = useScanner();
  const [credential, setCredential] = useState("");
  const [gates, setGates] = useState<GateStatus[]>([]);
  const [actions, setActions] = useState<GateAction[]>([]);
  const [presence, setPresence] = useState<PresenceRow[]>([]);
  const [insideQuery, setInsideQuery] = useState("");
  const [override, setOverride] = useState<{ gateCode: string; action: GateAction["action"] } | null>(null);
  const [showCamera, setShowCamera] = useState(false);

  const refresh = useCallback(async () => {
    const [st, pr] = await Promise.all([
      fetch("/api/gate/status", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/gate/presence", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    if (st) {
      setGates(st.gates);
      setActions(st.actions);
    }
    if (pr) setPresence(pr.presence);
  }, []);

  useEffect(() => {
    const first = window.setTimeout(() => void refresh(), 0);
    const id = window.setInterval(() => void refresh(), 15_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [refresh]);

  useEffect(() => scanner.subscribe(() => void refresh()), [scanner, refresh]);

  // Opened barriers fall back to closed after the relay pulse.
  useEffect(() => {
    if (!gates.some((g) => g.state === "open")) return;
    const t = window.setTimeout(() => void refresh(), Math.max(1600, scanner.policy.relayPulseMs + 200));
    return () => window.clearTimeout(t);
  }, [gates, refresh, scanner.policy.relayPulseMs]);

  const scan = async (value: string, source: ScanOutcome["source"]) => {
    if (!value.trim()) return;
    await scanner.submit(value, { source });
  };

  const inside = useMemo(() => {
    const q = insideQuery.trim().toLowerCase();
    return presence
      .filter((p) => p.status === "inside")
      .filter((p) => !q || `${p.workerName} ${p.workerCode} ${p.department}`.toLowerCase().includes(q))
      .sort((a, b) => (b.lastScanAt ?? "").localeCompare(a.lastScanAt ?? ""));
  }, [presence, insideQuery]);

  const last = scanner.last;
  const tone = last ? TONE_CLASSES[last.result === "error" ? "deny" : verdictTone(last)] : null;

  return (
    <div className="space-y-5">
      {/* Barriers */}
      <section className="grid gap-4 md:grid-cols-2" aria-label="Barriers">
        {(gates.length ? gates : [
          { gateCode: "GATE-01", name: "Main entrance barrier", direction: "entry", state: "closed", lastEvent: null, lastEventAt: null, deviceSeenAt: null },
          { gateCode: "GATE-02", name: "Main exit barrier", direction: "exit", state: "closed", lastEvent: null, lastEventAt: null, deviceSeenAt: null },
        ] as GateStatus[]).map((g) => {
          const open = g.state !== "closed";
          return (
            <article key={g.gateCode} className="surface-paper overflow-hidden rounded-[10px]">
              <div className={cn("h-2", open ? "bg-[#1E8E5A]" : "barrier-stripe")} aria-hidden />
              <div className="flex flex-wrap items-start gap-4 p-5">
                <span
                  className={cn(
                    "grid size-12 shrink-0 place-items-center rounded-md",
                    open ? "bg-[#1E8E5A]/12 text-[#146B43]" : "bg-[var(--surface-muted)] text-[var(--fg-heading)]",
                  )}
                >
                  {open ? <DoorOpen className="size-6" aria-hidden /> : <DoorClosed className="size-6" aria-hidden />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-[var(--fg-muted)]">
                    <span className="font-mono font-semibold text-[var(--fg-heading)]">{g.gateCode}</span> ·{" "}
                    {g.direction === "entry" ? "Entry" : "Exit"}
                  </p>
                  <h3 className="text-[17px] font-bold text-[var(--fg-heading)]">{g.name}</h3>
                  <p className="mt-1 text-[13.5px]" aria-live="polite">
                    <strong className={open ? "text-[#146B43]" : "text-[var(--fg-heading)]"}>{STATE_LABEL[g.state]}</strong>
                    {g.lastEvent ? (
                      <span className="text-[var(--fg-muted)]">
                        {" "}— {g.lastEvent}, {timeOf(g.lastEventAt)}
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[var(--fg-muted)]">
                    {g.deviceSeenAt ? `Controller last checked in ${timeOf(g.deviceSeenAt)}` : "No controller connected — browser scanning only"}
                  </p>
                </div>
                {canOverride ? (
                  <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-col">
                    <button type="button" className="btn btn-signal h-9 text-[13px]" onClick={() => setOverride({ gateCode: g.gateCode, action: "open" })}>
                      <LockOpen className="size-4" aria-hidden /> Open once
                    </button>
                    {g.state === "held_open" ? (
                      <button type="button" className="btn btn-ghost h-9 text-[13px]" onClick={() => setOverride({ gateCode: g.gateCode, action: "close" })}>
                        Close barrier
                      </button>
                    ) : (
                      <button type="button" className="btn btn-ghost h-9 text-[13px]" onClick={() => setOverride({ gateCode: g.gateCode, action: "hold_open" })}>
                        Hold open
                      </button>
                    )}
                  </div>
                ) : null}
              </div>
            </article>
          );
        })}
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Scanner + verdict */}
        <section className="surface-paper rounded-[10px] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-bold text-[var(--fg-heading)]">Scan a pass</h2>
              <p className="text-[13.5px] text-[var(--fg-muted)]">
                USB scanners work on any page. Type a badge code or plate here, or use the camera.
              </p>
            </div>
            <div className="flex rounded-md border border-[var(--hairline-strong)] p-0.5" role="radiogroup" aria-label="Direction">
              {(["auto", "entry", "exit"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={scanner.prefs.direction === d}
                  onClick={() => scanner.setPrefs({ direction: d })}
                  className={cn(
                    "rounded-[5px] px-3 py-1.5 text-[13px] font-semibold",
                    scanner.prefs.direction === d ? "bg-[#14212B] text-white" : "text-[var(--fg-muted)] hover:text-[var(--fg-heading)]",
                  )}
                >
                  {d === "auto" ? "Auto in/out" : d === "entry" ? "Entry only" : "Exit only"}
                </button>
              ))}
            </div>
          </div>

          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const v = credential;
              setCredential("");
              void scan(v, "manual");
            }}
          >
            <label htmlFor="gate-credential" className="sr-only">Badge code, RFID or plate number</label>
            <input
              id="gate-credential"
              value={credential}
              onChange={(e) => setCredential(e.target.value)}
              placeholder="AV-1001, RFID UID or plate (NCR-4821)"
              className="field h-11 font-mono"
              autoComplete="off"
              data-scanner-ignore
            />
            <button type="submit" className="btn btn-primary h-11 shrink-0" disabled={!credential.trim()}>
              {scanner.busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ScanLine className="size-4" aria-hidden />}
              Check
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
            <button type="button" onClick={() => setShowCamera((v) => !v)} className="font-semibold text-[#0A5C8A] hover:underline">
              {showCamera ? "Hide camera" : "Use camera"}
            </button>
            {demoCredentials.length ? (
              <>
                <span className="text-[var(--fg-muted)]">· Try:</span>
                {demoCredentials.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => void scan(d.value, "manual")}
                    className="rounded-[4px] border border-[var(--hairline-strong)] px-2 py-0.5 font-mono text-[12px] hover:border-[#0A5C8A]"
                  >
                    {d.label}
                  </button>
                ))}
              </>
            ) : null}
          </div>

          {showCamera ? (
            <div className="mt-4">
              <CameraScanner onRead={(v) => void scan(v, "camera")} />
            </div>
          ) : null}

          {/* Verdict */}
          <div
            className={cn(
              "mt-5 rounded-[10px] border-2 p-5 transition-colors",
              tone ? tone.panel : "border-dashed border-[var(--hairline-strong)]",
            )}
            aria-live="assertive"
          >
            {last && tone ? (
              <div className="flex flex-wrap items-start gap-4">
                <span className={cn("grid size-14 shrink-0 place-items-center rounded-full", tone.chip)}>
                  <VerdictIcon o={last} className="size-7" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cn("text-[15px] font-bold", tone.text)}>
                    {verdictTitle(last)}
                    {last.gateCode ? ` · ${last.gateCode}` : ""}
                    <span className="font-medium text-[var(--fg-muted)]"> · {timeOf(last.at)}</span>
                  </p>
                  <p className="mt-0.5 text-[26px] font-bold leading-tight text-[var(--fg-heading)] maskable">
                    {last.worker?.fullName ?? last.credential}
                  </p>
                  {last.worker ? (
                    <p className="text-[14px] text-[var(--fg-muted)]">
                      <span className="font-mono">{last.worker.code}</span> · {last.worker.role}
                      {last.worker.department ? ` · ${last.worker.department}` : ""}
                    </p>
                  ) : null}
                  {last.vehicle ? <PlateBadge plate={last.vehicle.plateNumber} className="mt-2 text-[15px]" /> : null}
                  <p className="mt-2 text-[14px]">{last.message}</p>
                  {!last.allowed && last.result !== "error" ? (
                    <p className="mt-1 text-[12.5px] text-[var(--fg-muted)]">Reason: {reasonText(last.reason)}</p>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="py-6 text-center text-[14px] text-[var(--fg-muted)]">
                Waiting for a scan. Results show here in large type for the guard.
              </p>
            )}
          </div>

          {/* This workstation's scan history */}
          {scanner.history.length > 1 ? (
            <div className="mt-5">
              <h3 className="text-[13.5px] font-semibold text-[var(--fg-heading)]">Earlier scans at this desk</h3>
              <ul className="mt-2 divide-y divide-[var(--hairline)]">
                {scanner.history.slice(1, 8).map((o) => {
                  const t = TONE_CLASSES[o.result === "error" ? "deny" : verdictTone(o)];
                  return (
                    <li key={o.id} className="flex items-center gap-3 py-2 text-[13.5px]">
                      <span className={cn("size-2 shrink-0 rounded-full", t.chip.split(" ")[0])} aria-hidden />
                      <span className="w-20 shrink-0 tabular-nums text-[var(--fg-muted)]">{timeOf(o.at)}</span>
                      <span className="min-w-0 flex-1 truncate font-medium">{o.worker?.fullName ?? o.credential}</span>
                      <span className={cn("shrink-0 text-[12.5px] font-semibold", t.text)}>{verdictTitle(o)}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </section>

        {/* Inside now + manual actions */}
        <div className="space-y-5">
          <section className="surface-paper rounded-[10px] p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-[17px] font-bold text-[var(--fg-heading)]">Inside the resort</h2>
              <span className="text-[24px] font-bold tabular-nums text-[var(--fg-heading)]">
                {presence.filter((p) => p.status === "inside").length}
              </span>
            </div>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--fg-muted)]" aria-hidden />
              <input
                value={insideQuery}
                onChange={(e) => setInsideQuery(e.target.value)}
                placeholder="Find a person"
                className="field h-10 pl-9"
                aria-label="Find a person inside"
              />
            </div>
            <ul className="mt-2 max-h-[340px] divide-y divide-[var(--hairline)] overflow-y-auto">
              {inside.length === 0 ? (
                <li className="py-6 text-center text-[13.5px] text-[var(--fg-muted)]">
                  {insideQuery ? "Nobody inside matches that name." : "No one has entered through the gate yet."}
                </li>
              ) : (
                inside.map((p) => (
                  <li key={p.workerId} className="flex items-center gap-3 py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold maskable">{p.workerName}</span>
                      <span className="block text-[12.5px] text-[var(--fg-muted)]">
                        <span className="font-mono">{p.workerCode}</span> · {p.department || p.role}
                      </span>
                    </span>
                    <span className="shrink-0 text-[12.5px] tabular-nums text-[var(--fg-muted)]">in {timeOf(p.lastScanAt)}</span>
                  </li>
                ))
              )}
            </ul>
          </section>

          <section className="surface-paper rounded-[10px] p-5">
            <h2 className="text-[17px] font-bold text-[var(--fg-heading)]">Manual barrier actions</h2>
            <p className="text-[13px] text-[var(--fg-muted)]">Every override is saved with the guard&apos;s name and reason.</p>
            <ul className="mt-3 divide-y divide-[var(--hairline)]">
              {actions.length === 0 ? (
                <li className="py-4 text-[13.5px] text-[var(--fg-muted)]">No manual overrides yet.</li>
              ) : (
                actions.slice(0, 8).map((a) => (
                  <li key={a.id} className="py-2 text-[13.5px]">
                    <p>
                      <strong>{a.action === "open" ? "Opened" : a.action === "hold_open" ? "Held open" : "Closed"}</strong>{" "}
                      <span className="font-mono">{a.gateCode}</span> · {a.actor}
                    </p>
                    <p className="text-[12.5px] text-[var(--fg-muted)]">
                      {formatDate(a.createdAt)} {timeOf(a.createdAt)} — {a.reason}
                    </p>
                  </li>
                ))
              )}
            </ul>
          </section>
        </div>
      </div>

      {override ? (
        <OverrideDialog
          gateCode={override.gateCode}
          action={override.action}
          requireReason={scanner.policy.requireOverrideReason}
          enabled={scanner.policy.allowManualOverride}
          onClose={() => setOverride(null)}
          onDone={() => {
            setOverride(null);
            void refresh();
          }}
        />
      ) : null}
    </div>
  );
}

const QUICK_REASONS = [
  "Delivery truck for the kitchen",
  "Guest shuttle / visitor",
  "Badge forgotten — identity checked by guard",
  "Emergency vehicle",
];

function OverrideDialog({
  gateCode,
  action,
  requireReason,
  enabled,
  onClose,
  onDone,
}: {
  gateCode: string;
  action: GateAction["action"];
  requireReason: boolean;
  enabled: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const verb = action === "open" ? "Open" : action === "hold_open" ? "Hold open" : "Close";
  const needReason = action !== "close" && requireReason;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/gate/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gateCode, action, reason }),
      });
      const j = (await res.json()) as { ok: boolean; message: string };
      if (!j.ok) {
        setError(j.message);
        return;
      }
      onDone();
    } catch {
      setError("Can't reach the server. The barrier was not changed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] grid place-items-center bg-[#14212B]/55 px-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="override-title"
        className="w-full max-w-md rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--surface)] shadow-tide-lg"
        data-scanner-ignore
      >
        <div className="barrier-stripe h-2 rounded-t-[10px]" aria-hidden />
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 id="override-title" className="text-[18px] font-bold text-[var(--fg-heading)]">
              {verb} {gateCode}
            </h2>
            <button type="button" onClick={onClose} className="grid size-8 place-items-center rounded-md hover:bg-[var(--surface-muted)]" aria-label="Cancel">
              <X className="size-4" />
            </button>
          </div>
          {!enabled && action !== "close" ? (
            <p className="mt-3 text-[14px] text-[#9B2A22]">
              Manual overrides are turned off in the system policy. An administrator can turn them on in Settings.
            </p>
          ) : (
            <>
              <label htmlFor="override-reason" className="mt-4 block text-[13.5px] font-semibold">
                Reason {needReason ? "" : "(optional)"}
              </label>
              <textarea
                id="override-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                autoFocus
                className="field mt-1.5 resize-none"
                placeholder="Who or what is passing, and why the barrier is opened by hand"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReason(r)}
                    className="rounded-full border border-[var(--hairline-strong)] px-2.5 py-1 text-[12px] hover:border-[#0A5C8A]"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </>
          )}
          {error ? <p className="mt-3 text-[13.5px] text-[#9B2A22]">{error}</p> : null}
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
            <button
              type="submit"
              disabled={busy || (needReason && reason.trim().length < 5) || (!enabled && action !== "close")}
              className={cn("btn", action === "close" ? "btn-primary" : "btn-signal")}
            >
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {verb} barrier
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
