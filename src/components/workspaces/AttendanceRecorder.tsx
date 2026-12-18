"use client";

import { useState } from "react";
import { Clock, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { LIVE_EVENT } from "@/lib/use-live";

/**
 * Manual attendance entry for supervisors — for staff who came in without
 * passing the gate scanner (e.g. a forgotten badge). Each press toggles the
 * person between clocked in and clocked out.
 */
export default function AttendanceRecorder({ workers }: { workers: { id: number; code: string; name: string }[] }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workerCode: code, method: "swipe" }),
      });
      const j = (await res.json()) as { ok: boolean; message: string };
      setMsg({ ok: j.ok, text: j.message });
      if (j.ok) window.dispatchEvent(new Event(LIVE_EVENT));
    } catch {
      setMsg({ ok: false, text: "Can't reach the server. Nothing was recorded." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="surface-paper flex flex-wrap items-end gap-3 rounded-[10px] p-4">
      <label className="min-w-[260px] flex-1 text-[13.5px] font-semibold">
        Record a clock-in or clock-out by hand
        <select value={code} onChange={(e) => setCode(e.target.value)} className="field mt-1.5">
          <option value="">Choose an employee</option>
          {workers.map((w) => (
            <option key={w.id} value={w.code}>{w.name} ({w.code})</option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={!code || busy} className="btn btn-primary h-[42px]">
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Clock className="size-4" aria-hidden />}
        Clock in / out
      </button>
      <p className={cn("w-full text-[13px]", msg ? (msg.ok ? "text-[#146B43]" : "text-[#9B2A22]") : "text-[var(--fg-muted)]")}>
        {msg?.text ?? "Most attendance is recorded automatically when staff pass the gate. Use this when someone came in without scanning."}
      </p>
    </form>
  );
}
