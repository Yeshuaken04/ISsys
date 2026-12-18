"use client";

import { useState } from "react";
import { CalendarPlus, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { LIVE_EVENT } from "@/lib/use-live";

const PRESETS = [
  { label: "Madaling-araw 05:00–13:00", title: "Madaling-araw Shift", start: "05:00", end: "13:00" },
  { label: "Tanghali 09:00–17:00", title: "Tanghali Shift", start: "09:00", end: "17:00" },
  { label: "Hapunan 15:00–23:00", title: "Hapunan Rush", start: "15:00", end: "23:00" },
  { label: "Hatinggabi 22:00–06:00", title: "Hatinggabi Watch", start: "22:00", end: "06:00" },
];

function todayPH() {
  return new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);
}

/** Create a shift for an employee (Table 6.1: creating and assigning work schedules). */
export default function ShiftCreator({
  workers,
  zones,
}: {
  workers: { id: number; name: string; code: string; zoneSlug: string }[];
  zones: { slug: string; name: string }[];
}) {
  const [f, setF] = useState({ workerId: 0, zoneSlug: "", shiftDate: todayPH(), title: PRESETS[1].title, startTime: PRESETS[1].start, endTime: PRESETS[1].end });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/shifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      const j = (await res.json()) as { ok: boolean; message: string };
      setMsg({ ok: j.ok, text: j.message });
      if (j.ok) window.dispatchEvent(new Event(LIVE_EVENT));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="surface-paper rounded-[10px] p-4">
      <h2 className="text-[15px] font-bold text-[var(--fg-heading)]">Add a shift</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_0.9fr_1.4fr_auto]">
        <label className="text-[13px] font-semibold">
          Employee
          <select
            value={f.workerId}
            onChange={(e) => {
              const id = Number(e.target.value);
              const w = workers.find((x) => x.id === id);
              setF({ ...f, workerId: id, zoneSlug: f.zoneSlug || w?.zoneSlug || "" });
            }}
            className="field mt-1"
            required
          >
            <option value={0} disabled>Choose…</option>
            {workers.map((w) => <option key={w.id} value={w.id}>{w.name} ({w.code})</option>)}
          </select>
        </label>
        <label className="text-[13px] font-semibold">
          Zone
          <select value={f.zoneSlug} onChange={(e) => setF({ ...f, zoneSlug: e.target.value })} className="field mt-1" required>
            <option value="" disabled>Choose…</option>
            {zones.map((z) => <option key={z.slug} value={z.slug}>{z.name}</option>)}
          </select>
        </label>
        <label className="text-[13px] font-semibold">
          Date
          <input type="date" value={f.shiftDate} onChange={(e) => setF({ ...f, shiftDate: e.target.value })} className="field mt-1" required />
        </label>
        <label className="text-[13px] font-semibold">
          Shift
          <select
            value={PRESETS.findIndex((p) => p.start === f.startTime && p.end === f.endTime)}
            onChange={(e) => {
              const p = PRESETS[Number(e.target.value)];
              if (p) setF({ ...f, title: p.title, startTime: p.start, endTime: p.end });
            }}
            className="field mt-1"
          >
            {PRESETS.map((p, i) => <option key={p.title} value={i}>{p.label}</option>)}
            <option value={-1} disabled>Custom times</option>
          </select>
        </label>
        <button type="submit" disabled={busy || !f.workerId || !f.zoneSlug} className="btn btn-primary self-end">
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <CalendarPlus className="size-4" aria-hidden />}
          Add shift
        </button>
      </div>
      <details className="mt-2 text-[13px]">
        <summary className="cursor-pointer text-[var(--fg-muted)]">Custom start and end time</summary>
        <div className="mt-2 flex flex-wrap gap-3">
          <label className="font-semibold">Start <input type="time" value={f.startTime} onChange={(e) => setF({ ...f, startTime: e.target.value, title: "Custom Shift" })} className="field mt-1 w-32" /></label>
          <label className="font-semibold">End <input type="time" value={f.endTime} onChange={(e) => setF({ ...f, endTime: e.target.value, title: "Custom Shift" })} className="field mt-1 w-32" /></label>
        </div>
      </details>
      {msg ? <p className={cn("mt-2 text-[13px]", msg.ok ? "text-[#146B43]" : "text-[#9B2A22]")}>{msg.text}</p> : null}
    </form>
  );
}
