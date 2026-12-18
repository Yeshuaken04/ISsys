"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { KeystrokeBurstDetector, normalizeScan, type Terminator } from "@/lib/scanner";
import { DEFAULT_SYSTEM_SETTINGS, type SystemSettings } from "@/lib/settings";

/**
 * Global scanner (capstone GlobalScannerProvider).
 *
 * While an operator with gate rights is signed in, a keyboard-emulating USB
 * barcode / RFID reader works on every page: keystroke bursts faster than the
 * policy's per-key limit that end in Enter/Tab are treated as scans, queued
 * (never dropped) and sent to /api/gate/scan. Typing inside form fields is
 * never intercepted. Per-workstation preferences live in localStorage; the
 * system-wide policy comes from /api/settings.
 */

export interface ScanOutcome {
  id: string;
  credential: string;
  source: "usb_gun" | "camera" | "manual";
  at: number;
  ok: boolean;
  allowed: boolean;
  result: "allowed" | "denied" | "duplicate" | "error";
  reason: string;
  message: string;
  direction?: "entry" | "exit";
  gateCode?: string;
  worker?: { id: number; code: string; fullName: string; role: string; department?: string };
  vehicle?: { id: number; plateNumber: string; vehicleType: string };
}

export interface WorkstationPrefs {
  enabled: boolean;
  direction: "auto" | "entry" | "exit";
  terminator: Terminator;
  prefix: string;
  suffix: string;
  sound: boolean;
}

const DEFAULT_PREFS: WorkstationPrefs = {
  enabled: true,
  direction: "auto",
  terminator: "enter_or_tab",
  prefix: "",
  suffix: "",
  sound: true,
};

const PREFS_KEY = "is-scanner-prefs";

interface ScannerContextValue {
  available: boolean;
  prefs: WorkstationPrefs;
  setPrefs: (patch: Partial<WorkstationPrefs>) => void;
  policy: SystemSettings;
  reloadPolicy: () => Promise<void>;
  history: ScanOutcome[];
  last: ScanOutcome | null;
  busy: boolean;
  queued: number;
  lastBurst: { value: string; avgIntervalMs: number; at: number } | null;
  submit: (
    credential: string,
    opts?: { source?: ScanOutcome["source"]; direction?: WorkstationPrefs["direction"]; gateCode?: string },
  ) => Promise<ScanOutcome | null>;
  subscribe: (fn: (o: ScanOutcome) => void) => () => void;
  dismiss: () => void;
}

const ScannerContext = createContext<ScannerContextValue | null>(null);

export function useScanner(): ScannerContextValue {
  const ctx = useContext(ScannerContext);
  if (!ctx) throw new Error("useScanner must be used inside <ScannerProvider>");
  return ctx;
}

/** Optional hook for components that may render outside the provider. */
export function useOptionalScanner(): ScannerContextValue | null {
  return useContext(ScannerContext);
}

function readPrefs(): WorkstationPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<WorkstationPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.closest("[data-scanner-ignore]")) return true;
  const tag = el.tagName;
  if (tag === "INPUT") {
    const type = (el as HTMLInputElement).type;
    return !["button", "checkbox", "radio", "submit", "reset", "range", "color", "file"].includes(type);
  }
  return tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

let audioCtx: AudioContext | null = null;
function beep(allowed: boolean) {
  try {
    audioCtx ??= new AudioContext();
    const ctx = audioCtx;
    const tones = allowed ? [880, 1320] : [330, 220];
    tones.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = allowed ? "sine" : "square";
      gain.gain.value = 0.06;
      osc.connect(gain).connect(ctx.destination);
      const t = ctx.currentTime + i * 0.12;
      osc.start(t);
      osc.stop(t + 0.1);
    });
  } catch {
    /* audio blocked until first user gesture */
  }
}

export default function ScannerProvider({
  children,
  enabled,
}: {
  children: ReactNode;
  /** False for roles without gate.scan — the provider then stays inert. */
  enabled: boolean;
}) {
  const [prefs, setPrefsState] = useState<WorkstationPrefs>(DEFAULT_PREFS);
  const [policy, setPolicy] = useState<SystemSettings>(DEFAULT_SYSTEM_SETTINGS);
  const [history, setHistory] = useState<ScanOutcome[]>([]);
  const [last, setLast] = useState<ScanOutcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [queued, setQueued] = useState(0);
  const [lastBurst, setLastBurst] = useState<ScannerContextValue["lastBurst"]>(null);

  const listeners = useRef(new Set<(o: ScanOutcome) => void>());
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const prefsRef = useRef(prefs);
  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  // Load workstation prefs after mount (localStorage is client-only).
  useEffect(() => {
    const stored = readPrefs();
    const id = window.setTimeout(() => setPrefsState(stored), 0);
    return () => window.clearTimeout(id);
  }, []);

  const setPrefs = useCallback((patch: Partial<WorkstationPrefs>) => {
    setPrefsState((cur) => {
      const next = { ...cur, ...patch };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        /* private mode */
      }
      return next;
    });
  }, []);

  const reloadPolicy = useCallback(async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      if (!res.ok) return;
      const j = (await res.json()) as { settings?: SystemSettings };
      if (j.settings) setPolicy(j.settings);
    } catch {
      /* offline — keep defaults */
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const id = window.setTimeout(() => void reloadPolicy(), 0);
    return () => window.clearTimeout(id);
  }, [enabled, reloadPolicy]);

  const submit = useCallback<ScannerContextValue["submit"]>(
    (credential, opts = {}) => {
      const value = normalizeScan(credential, prefsRef.current.prefix, prefsRef.current.suffix);
      if (!value) return Promise.resolve(null);
      setQueued((n) => n + 1);
      // Scans are processed strictly in order — none are dropped.
      const run = chain.current.then(async () => {
        setBusy(true);
        const source = opts.source ?? "manual";
        let outcome: ScanOutcome;
        try {
          const res = await fetch("/api/gate/scan", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              credential: value,
              direction: opts.direction ?? prefsRef.current.direction,
              gateCode: opts.gateCode,
              source,
            }),
          });
          const j = (await res.json().catch(() => ({}))) as Partial<ScanOutcome> & { message?: string };
          outcome = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            credential: value,
            source,
            at: Date.now(),
            ok: Boolean(j.ok),
            allowed: Boolean(j.allowed),
            result: res.ok ? ((j.result as ScanOutcome["result"]) ?? "denied") : "error",
            reason: j.reason ?? (res.ok ? "" : `HTTP_${res.status}`),
            message:
              j.message ??
              (res.status === 401 ? "Your session ended. Sign in again to keep scanning." : "The scan didn't go through."),
            direction: j.direction,
            gateCode: j.gateCode,
            worker: j.worker,
            vehicle: j.vehicle,
          };
        } catch {
          outcome = {
            id: `${Date.now()}`,
            credential: value,
            source,
            at: Date.now(),
            ok: false,
            allowed: false,
            result: "error",
            reason: "NETWORK",
            message: "No connection to the server. The scan was not recorded — scan again when back online.",
          };
        }
        setLast(outcome);
        setHistory((h) => [outcome, ...h].slice(0, 30));
        if (prefsRef.current.sound) beep(outcome.allowed);
        listeners.current.forEach((fn) => fn(outcome));
        if (outcome.allowed) window.dispatchEvent(new Event("is:data-changed"));
        setBusy(false);
        setQueued((n) => Math.max(0, n - 1));
        return outcome;
      });
      chain.current = run.catch(() => undefined);
      return run;
    },
    [],
  );

  // USB / HID scanner burst detection on every page.
  useEffect(() => {
    if (!enabled || !prefs.enabled || !policy.globalScannerEnabled) return;
    const detector = new KeystrokeBurstDetector({
      minLength: policy.minCodeLength,
      maxInterKeyMs: policy.maxKeyIntervalMs,
      terminator: prefs.terminator,
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) {
        detector.reset();
        return;
      }
      if (isTypingTarget(e.target)) {
        detector.reset();
        return;
      }
      const r = detector.feed(e.key, performance.now());
      // Swallow the terminator of a real burst so Enter doesn't click a
      // focused button and Tab doesn't move focus.
      if (r.kind === "scan") {
        e.preventDefault();
        setLastBurst({ value: r.value, avgIntervalMs: r.avgIntervalMs, at: Date.now() });
        void submit(r.value, { source: "usb_gun" });
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [enabled, prefs.enabled, prefs.terminator, policy.globalScannerEnabled, policy.minCodeLength, policy.maxKeyIntervalMs, submit]);

  const subscribe = useCallback((fn: (o: ScanOutcome) => void) => {
    listeners.current.add(fn);
    return () => {
      listeners.current.delete(fn);
    };
  }, []);

  const dismiss = useCallback(() => setLast(null), []);

  const value = useMemo<ScannerContextValue>(
    () => ({
      available: enabled,
      prefs,
      setPrefs,
      policy,
      reloadPolicy,
      history,
      last,
      busy,
      queued,
      lastBurst,
      submit,
      subscribe,
      dismiss,
    }),
    [enabled, prefs, setPrefs, policy, reloadPolicy, history, last, busy, queued, lastBurst, submit, subscribe, dismiss],
  );

  return <ScannerContext.Provider value={value}>{children}</ScannerContext.Provider>;
}
