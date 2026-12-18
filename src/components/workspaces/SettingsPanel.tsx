"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, RotateCcw, Save } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/lib/i18n";
import { useOptionalScanner } from "@/components/gate/ScannerProvider";
import { DEFAULT_SYSTEM_SETTINGS, type SystemSettings } from "@/lib/settings";

type Msg = { ok: boolean; text: string } | null;

function Panel({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="surface-paper rounded-[10px] p-5">
      <h2 className="text-[17px] font-bold text-[var(--fg-heading)]">{title}</h2>
      {description ? <p className="mt-0.5 text-[13.5px] text-[var(--fg-muted)]">{description}</p> : null}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Toggle({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  return (
    <label className={cn("flex items-start gap-3", disabled && "opacity-60")}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-4 accent-[#0A5C8A]" />
      <span>
        <span className="block text-[14px] font-semibold">{label}</span>
        {hint ? <span className="block text-[12.5px] text-[var(--fg-muted)]">{hint}</span> : null}
      </span>
    </label>
  );
}

function NumberField({ label, hint, value, onChange, step = 1, min, max, unit, disabled }: { label: string; hint?: string; value: number; onChange: (v: number) => void; step?: number; min: number; max: number; unit: string; disabled?: boolean }) {
  return (
    <label className="block text-[14px] font-semibold">
      {label}
      <span className="mt-1.5 flex items-center gap-2">
        <input type="number" value={value} step={step} min={min} max={max} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className="field w-28 tabular-nums" />
        <span className="text-[13px] font-normal text-[var(--fg-muted)]">{unit}</span>
      </span>
      {hint ? <span className="mt-1 block text-[12.5px] font-normal text-[var(--fg-muted)]">{hint}</span> : null}
    </label>
  );
}

export default function SettingsPanel({ canScan, canEditPolicy, canReset }: { canScan: boolean; canEditPolicy: boolean; canReset: boolean }) {
  const scanner = useOptionalScanner();
  const { theme, toggleTheme, locale, toggleLocale } = usePreferences();

  // System policy
  const [policy, setPolicy] = useState<SystemSettings>(DEFAULT_SYSTEM_SETTINGS);
  const [policyMsg, setPolicyMsg] = useState<Msg>(null);
  const [savingPolicy, setSavingPolicy] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { settings?: SystemSettings }) => {
        if (alive && j.settings) setPolicy(j.settings);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const savePolicy = async () => {
    setSavingPolicy(true);
    setPolicyMsg(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(policy),
      });
      const j = (await res.json()) as { ok: boolean; message?: string; settings?: SystemSettings };
      if (j.settings) setPolicy(j.settings);
      setPolicyMsg({ ok: j.ok, text: j.message ?? (j.ok ? "Saved." : "Couldn't save.") });
      await scanner?.reloadPolicy();
    } finally {
      setSavingPolicy(false);
    }
  };

  // Scanner tester
  const [testText, setTestText] = useState("");
  const [testResult, setTestResult] = useState<string | null>(null);
  const lastKeyAt = useRef<number[]>([]);

  // Password
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwMsg, setPwMsg] = useState<Msg>(null);
  const [pwBusy, setPwBusy] = useState(false);
  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.next !== pw.confirm) {
      setPwMsg({ ok: false, text: "The new passwords don't match." });
      return;
    }
    setPwBusy(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current: pw.current, next: pw.next }),
      });
      const j = (await res.json()) as { ok: boolean; message: string };
      setPwMsg({ ok: j.ok, text: j.message });
      if (j.ok) setPw({ current: "", next: "", confirm: "" });
    } finally {
      setPwBusy(false);
    }
  };

  // Reset
  const [resetMsg, setResetMsg] = useState<Msg>(null);
  const resetDemo = async () => {
    if (!window.confirm("Restore the sample data? Every change made since will be lost.")) return;
    const res = await fetch("/api/reset", { method: "POST" });
    const j = (await res.json()) as { ok: boolean; message: string };
    setResetMsg({ ok: j.ok, text: j.message });
  };

  const p = policy;
  const setP = (patch: Partial<SystemSettings>) => setPolicy((cur) => ({ ...cur, ...patch }));
  const ro = !canEditPolicy;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {canScan && scanner ? (
        <Panel title="Scanner on this computer" description="Saved in this browser only. Other workstations keep their own settings.">
          <Toggle
            checked={scanner.prefs.enabled}
            onChange={(v) => scanner.setPrefs({ enabled: v })}
            label="Listen for a USB scanner on every page"
            hint="Typing inside text boxes is never treated as a scan."
          />
          <label className="block text-[14px] font-semibold">
            Default direction
            <select value={scanner.prefs.direction} onChange={(e) => scanner.setPrefs({ direction: e.target.value as "auto" | "entry" | "exit" })} className="field mt-1.5">
              <option value="auto">Auto — alternate entry and exit per person</option>
              <option value="entry">Entry only (GATE-01)</option>
              <option value="exit">Exit only (GATE-02)</option>
            </select>
          </label>
          <label className="block text-[14px] font-semibold">
            Scanner ends each code with
            <select value={scanner.prefs.terminator} onChange={(e) => scanner.setPrefs({ terminator: e.target.value as "enter" | "tab" | "enter_or_tab" })} className="field mt-1.5">
              <option value="enter_or_tab">Enter or Tab</option>
              <option value="enter">Enter only</option>
              <option value="tab">Tab only</option>
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-[14px] font-semibold">
              Strip prefix
              <input value={scanner.prefs.prefix} onChange={(e) => scanner.setPrefs({ prefix: e.target.value })} className="field mt-1.5 font-mono" placeholder="none" />
            </label>
            <label className="block text-[14px] font-semibold">
              Strip suffix
              <input value={scanner.prefs.suffix} onChange={(e) => scanner.setPrefs({ suffix: e.target.value })} className="field mt-1.5 font-mono" placeholder="none" />
            </label>
          </div>
          <Toggle checked={scanner.prefs.sound} onChange={(v) => scanner.setPrefs({ sound: v })} label="Beep on each result" hint="High tone when allowed, low tone when refused." />

          <div className="rounded-md border border-[var(--hairline)] bg-[var(--bg)] p-4" data-scanner-ignore>
            <p className="text-[14px] font-semibold">Test your scanner</p>
            <p className="text-[12.5px] text-[var(--fg-muted)]">
              Click the box and scan a badge. We&apos;ll tell you whether it arrived as a scanner burst or as typing. Nothing is sent to the gate.
            </p>
            <input
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              onKeyDown={(e) => {
                const now = performance.now();
                if (e.key === "Enter" || e.key === "Tab") {
                  e.preventDefault();
                  const times = lastKeyAt.current;
                  const avg = times.length > 1 ? (times[times.length - 1] - times[0]) / (times.length - 1) : 999;
                  const ok = times.length >= p.minCodeLength && avg <= p.maxKeyIntervalMs;
                  setTestResult(
                    ok
                      ? `Detected as a scanner: "${testText}" — ${times.length} characters, ${avg.toFixed(1)} ms per key.`
                      : `Looks like typing (${avg.toFixed(0)} ms per key). Scanners send keys under ${p.maxKeyIntervalMs} ms apart.`,
                  );
                  lastKeyAt.current = [];
                  setTestText("");
                } else if (e.key.length === 1) {
                  lastKeyAt.current.push(now);
                }
              }}
              className="field mt-2 font-mono"
              placeholder="Scan here"
              aria-label="Scanner test box"
            />
            {testResult ? <p className="mt-2 text-[13px]">{testResult}</p> : null}
            {scanner.lastBurst ? (
              <p className="mt-1 text-[12.5px] text-[var(--fg-muted)]">
                Last scan picked up on a page: <span className="font-mono">{scanner.lastBurst.value}</span> ({scanner.lastBurst.avgIntervalMs} ms per key)
              </p>
            ) : null}
          </div>
        </Panel>
      ) : null}

      {canScan ? (
        <Panel
          title="Scanner and gate policy"
          description={canEditPolicy ? "Applies to every workstation and gate controller." : "Set by an administrator. Shown for reference."}
        >
          <Toggle disabled={ro} checked={p.globalScannerEnabled} onChange={(v) => setP({ globalScannerEnabled: v })} label="Allow USB scanning on every page" />
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberField disabled={ro} label="Duplicate cooldown" value={p.duplicateCooldownSec} onChange={(v) => setP({ duplicateCooldownSec: v })} step={0.5} min={0.5} max={30} unit="seconds" hint="Same person at the same gate is ignored for this long." />
            <NumberField disabled={ro} label="Auto in/out wait" value={p.autoToggleMinSec} onChange={(v) => setP({ autoToggleMinSec: v })} min={0} max={120} unit="seconds" hint="Stops one wave of a badge from counting as entry then exit." />
            <NumberField disabled={ro} label="Shortest code" value={p.minCodeLength} onChange={(v) => setP({ minCodeLength: v })} min={3} max={32} unit="characters" />
            <NumberField disabled={ro} label="Scanner key speed" value={p.maxKeyIntervalMs} onChange={(v) => setP({ maxKeyIntervalMs: v })} min={10} max={120} unit="ms per key" hint="Faster than this counts as a scanner." />
            <NumberField disabled={ro} label="Barrier relay pulse" value={p.relayPulseMs} onChange={(v) => setP({ relayPulseMs: v })} step={100} min={200} max={10000} unit="ms" />
          </div>
          <Toggle disabled={ro} checked={p.allowManualOverride} onChange={(v) => setP({ allowManualOverride: v })} label="Let guards open the barrier by hand" />
          <Toggle disabled={ro} checked={p.requireOverrideReason} onChange={(v) => setP({ requireOverrideReason: v })} label="Require a written reason for manual openings" />
          <Toggle disabled={ro} checked={p.denyOffShiftEntry} onChange={(v) => setP({ denyOffShiftEntry: v })} label="Refuse entry to staff with no shift today" hint="A supervisor can still open the barrier manually." />
          {canEditPolicy ? (
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => void savePolicy()} disabled={savingPolicy} className="btn btn-primary">
                {savingPolicy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
                Save policy
              </button>
              {policyMsg ? <span className={cn("text-[13px]", policyMsg.ok ? "text-[#146B43]" : "text-[#9B2A22]")}>{policyMsg.text}</span> : null}
            </div>
          ) : null}
        </Panel>
      ) : null}

      <Panel title="Appearance">
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={toggleTheme} className="btn btn-ghost">
            Theme: {theme === "light" ? "Light" : "Dark"}
          </button>
          <button type="button" onClick={toggleLocale} className="btn btn-ghost">
            Language: {locale === "en" ? "English" : "Filipino"}
          </button>
        </div>
      </Panel>

      <Panel title="Change my password" description="Other devices signed in to your account will be signed out.">
        <form onSubmit={changePassword} className="space-y-3">
          <label className="block text-[14px] font-semibold">
            Current password
            <input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} className="field mt-1.5" autoComplete="current-password" required />
          </label>
          <label className="block text-[14px] font-semibold">
            New password
            <input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className="field mt-1.5" autoComplete="new-password" minLength={8} required />
          </label>
          <label className="block text-[14px] font-semibold">
            Repeat new password
            <input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} className="field mt-1.5" autoComplete="new-password" minLength={8} required />
          </label>
          <div className="flex items-center gap-3">
            <button type="submit" disabled={pwBusy} className="btn btn-primary">
              {pwBusy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              Change password
            </button>
            {pwMsg ? <span className={cn("text-[13px]", pwMsg.ok ? "text-[#146B43]" : "text-[#9B2A22]")}>{pwMsg.text}</span> : null}
          </div>
        </form>
      </Panel>

      {canReset ? (
        <Panel title="Sample data" description="Puts back the original employees, schedules and gate logs used for demonstrations.">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => void resetDemo()} className="btn btn-ghost border-[#C8372D]/40 text-[#9B2A22]">
              <RotateCcw className="size-4" aria-hidden /> Restore sample data
            </button>
            {resetMsg ? <span className={cn("text-[13px]", resetMsg.ok ? "text-[#146B43]" : "text-[#9B2A22]")}>{resetMsg.text}</span> : null}
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
