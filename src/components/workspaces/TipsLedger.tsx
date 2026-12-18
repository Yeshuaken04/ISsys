"use client";

import { useState } from "react";
import { Banknote, Loader2 } from "lucide-react";
import { StatusPill } from "@/components/motion/Overlays";
import { useToast } from "@/components/motion/Toast";
import { useLiveOverview } from "@/lib/use-live";
import { formatDate, peso } from "@/lib/utils";
import type { OverviewPayload } from "@/lib/types";

/**
 * Tips & gratuity ledger — ported from CREMS tips tracking. Guest tips are
 * pooled per shift and tracked against verified hours for payroll fairness.
 */
export default function TipsLedger({ initial }: { initial: OverviewPayload }) {
  const { data, refresh } = useLiveOverview(initial);
  const toast = useToast();
  const [workerId, setWorkerId] = useState<number>(data.workers[0]?.id ?? 0);
  const [amount, setAmount] = useState("");
  const [hours, setHours] = useState("8");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const total = data.tips.reduce((acc, t) => acc + t.amount, 0);
  const byWorker = new Map<number, number>();
  for (const t of data.tips) byWorker.set(t.workerId, (byWorker.get(t.workerId) ?? 0) + t.amount);
  const top = [...byWorker.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const submit = async () => {
    const value = Number(amount);
    if (!workerId || !Number.isFinite(value) || value <= 0) {
      toast.push({ title: "Enter a worker and a positive amount", tone: "warning" });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/tips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workerId,
          amount: value,
          hours: Number(hours) || undefined,
          note,
        }),
      });
      const json = (await res.json()) as { ok: boolean; message: string };
      toast.push({
        title: json.ok ? "Tip recorded" : "Tip rejected",
        description: json.message,
        tone: json.ok ? "success" : "warning",
      });
      if (json.ok) {
        setAmount("");
        setNote("");
        await refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="surface-paper rounded-[14px] p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="tide-tag text-[#0B2A3A]">Ledger 03 · Tips &amp; Gratuities</span>
          <h3 className="mt-3 font-display text-[21px] font-semibold text-[var(--fg-heading)]">
            Guest tip pool · {data.tips.length} entries
          </h3>
          <p className="mt-1.5 text-[13px] text-[var(--fg-muted)]">
            {peso(total, true)} pooled this cycle — distributed against verified shift hours.
          </p>
        </div>
        <Banknote className="size-5 text-[#1F7A8C]" aria-hidden />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        {/* Add tip */}
        <form
          className="flex flex-col gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
            Record a tip pool entry
          </p>
          <select
            value={workerId}
            onChange={(e) => setWorkerId(Number(e.target.value))}
            className="h-10 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[13px] text-[var(--fg)]"
          >
            {data.workers.map((w) => (
              <option key={w.id} value={w.id}>
                {w.fullName} · {w.code}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                Amount (₱)
              </span>
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                inputMode="decimal"
                placeholder="1250"
                className="h-10 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 font-mono text-[13px]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                Hours
              </span>
              <input
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                inputMode="decimal"
                className="h-10 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 font-mono text-[13px]"
              />
            </label>
          </div>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Boardwalk morning pool"
            className="h-10 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[13px]"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#0B2A3A] px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F8F5EE] disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            Record tip
          </button>
        </form>

        {/* Ledger */}
        <div className="flex flex-col gap-3">
          {top.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {top.map(([wid, amt]) => {
                const w = data.workers.find((x) => x.id === wid);
                return (
                  <StatusPill key={wid} className="border-[#1F7A8C]/35 bg-[#1F7A8C]/10 text-[#14473A] dark:text-[#B2E2D5]">
                    {w?.fullName.split(" ")[0] ?? "Worker"} · {peso(amt, true)}
                  </StatusPill>
                );
              })}
            </div>
          ) : null}
          <ul className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
            {data.tips.map((tip) => (
              <li
                key={tip.id}
                className="flex items-center justify-between gap-3 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg)]/55 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[var(--fg-heading)]">
                    {tip.workerName}
                  </p>
                  <p className="truncate font-mono text-[10.5px] text-[var(--fg-muted)]">
                    {formatDate(tip.entryDate)} · {tip.hours}h · {tip.note || "Tip pool"}
                  </p>
                </div>
                <span className="font-mono text-[13px] font-bold text-[#1F7A8C]">
                  {peso(tip.amount, true)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
