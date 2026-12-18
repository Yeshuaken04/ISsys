"use client";

import { useState } from "react";
import { ClipboardPlus, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { LIVE_EVENT } from "@/lib/use-live";

/** Assign a task to an employee (Table 6.1: work assignment management). */
export default function TaskCreator({
  workers,
  zones,
}: {
  workers: { id: number; name: string; code: string; zoneSlug: string }[];
  zones: { slug: string; name: string }[];
}) {
  const [f, setF] = useState({ title: "", assigneeId: 0, zoneSlug: "", priority: "normal", dueTime: "14:00" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      const j = (await res.json()) as { ok: boolean; message: string };
      setMsg({ ok: j.ok, text: j.message });
      if (j.ok) {
        setF((cur) => ({ ...cur, title: "" }));
        window.dispatchEvent(new Event(LIVE_EVENT));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="surface-paper rounded-[10px] p-4">
      <h2 className="text-[15px] font-bold text-[var(--fg-heading)]">Assign a task</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-[2fr_1.3fr_1fr_0.8fr_0.7fr_auto]">
        <label className="text-[13px] font-semibold sm:col-span-2 xl:col-span-1">
          Task
          <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className="field mt-1" placeholder="Restock towels at the pool kiosk" required />
        </label>
        <label className="text-[13px] font-semibold">
          Assign to
          <select
            value={f.assigneeId}
            onChange={(e) => {
              const id = Number(e.target.value);
              const w = workers.find((x) => x.id === id);
              setF({ ...f, assigneeId: id, zoneSlug: f.zoneSlug || w?.zoneSlug || "" });
            }}
            className="field mt-1"
            required
          >
            <option value={0} disabled>Choose…</option>
            {workers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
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
          Priority
          <select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })} className="field mt-1">
            <option value="urgent">Urgent</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
        </label>
        <label className="text-[13px] font-semibold">
          Due
          <input type="time" value={f.dueTime} onChange={(e) => setF({ ...f, dueTime: e.target.value })} className="field mt-1" required />
        </label>
        <button type="submit" disabled={busy || !f.assigneeId || !f.zoneSlug || f.title.trim().length < 3} className="btn btn-primary self-end">
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ClipboardPlus className="size-4" aria-hidden />}
          Assign
        </button>
      </div>
      {msg ? <p className={cn("mt-2 text-[13px]", msg.ok ? "text-[#146B43]" : "text-[#9B2A22]")}>{msg.text}</p> : null}
    </form>
  );
}
