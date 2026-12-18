"use client";

import { useState } from "react";
import { CalendarClock, Check, Copy, Users, X } from "lucide-react";
import { CalmWatersState } from "@/components/motion/Loaders";
import { StatusPill } from "@/components/motion/Overlays";
import { useToast } from "@/components/motion/Toast";
import { useLiveOverview } from "@/lib/use-live";
import { avatarStyle, cn, formatDate, initials } from "@/lib/utils";
import type { OverviewPayload } from "@/lib/types";

/**
 * Real shift-swap approvals + week copy — ported from CREMS supervisor
 * operations (create-swap / decide-swap / copy-week).
 */
export default function SwapRequestsPanel({ initial }: { initial: OverviewPayload }) {
  const { data, refresh } = useLiveOverview(initial);
  const toast = useToast();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [copying, setCopying] = useState(false);

  const pending = data.swaps.filter((s) => s.status === "pending");
  const decided = data.swaps.filter((s) => s.status !== "pending").slice(0, 6);

  const decide = async (id: number, decision: "approved" | "declined") => {
    setBusyId(id);
    try {
      const res = await fetch("/api/swaps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "decide", id, decision }),
      });
      const json = (await res.json()) as { ok: boolean; message: string };
      toast.push({
        title: decision === "approved" ? "Swap approved" : "Swap declined",
        description: json.message,
        tone: json.ok ? "success" : "warning",
      });
      if (json.ok) void refresh();
    } catch {
      toast.push({ title: "Decision failed", tone: "critical" });
    } finally {
      setBusyId(null);
    }
  };

  const copyWeek = async () => {
    setCopying(true);
    try {
      // Copy the week containing today forward 7 days.
      const today = new Date().toISOString().slice(0, 10);
      const dow = new Date(`${today}T12:00:00Z`).getUTCDay();
      const monday = new Date(`${today}T12:00:00Z`);
      monday.setUTCDate(monday.getUTCDate() - ((dow + 6) % 7));
      const res = await fetch("/api/swaps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "copy-week", startDate: monday.toISOString().slice(0, 10) }),
      });
      const json = (await res.json()) as { ok: boolean; message: string };
      toast.push({ title: "Week copied", description: json.message, tone: json.ok ? "success" : "warning" });
      if (json.ok) void refresh();
    } finally {
      setCopying(false);
    }
  };

  return (
    <section className="surface-paper rounded-4xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-[15px] font-semibold tracking-tight text-[var(--fg-heading)]">
            Shift swap requests
          </h3>
          <p className="mt-0.5 text-[12px] text-[var(--fg-muted)]">
            {pending.length} pending coverage request{pending.length === 1 ? "" : "s"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void copyWeek()}
          disabled={copying}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-[var(--hairline-strong)] px-3.5 text-[12px] font-semibold text-[var(--fg-muted)] transition-colors hover:border-[#0A5C8A] hover:text-[#0A5C8A] disabled:opacity-50"
        >
          <Copy className="size-3.5" aria-hidden />
          {copying ? "Copying…" : "Copy week +7d"}
        </button>
      </div>

      {pending.length === 0 ? (
        <CalmWatersState
          title="No swap requests waiting"
          description="Coverage requests from the roster appear here for one-tap approval."
        />
      ) : (
        <ul className="mt-4 space-y-2.5">
          {pending.map((swap) => (
            <li
              key={swap.id}
              className="flex flex-wrap items-center gap-3 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg)] p-3"
            >
              <span className="flex items-center gap-2">
                <span
                  className="grid size-8 place-items-center rounded-lg font-display text-[10px] font-bold"
                  style={avatarStyle(200)}
                  aria-hidden
                >
                  {initials(swap.requesterName)}
                </span>
                <span className="grid size-8 place-items-center rounded-lg font-display text-[10px] font-bold"
                  style={avatarStyle(20)}
                  aria-hidden
                >
                  {initials(swap.targetName)}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-[var(--fg-heading)]">
                  {swap.requesterName} → {swap.targetName}
                </span>
                <span className="block truncate font-mono text-[10.5px] text-[var(--fg-muted)]">
                  {formatDate(swap.shiftDate)} · {swap.zoneName} · {swap.note}
                </span>
              </span>
              <StatusPill className="border-sand-400/35 bg-sand-400/10 text-[var(--fg-muted)]">
                Pending
              </StatusPill>
              <span className="flex gap-1.5">
                <button
                  type="button"
                  disabled={busyId === swap.id}
                  onClick={() => void decide(swap.id, "approved")}
                  className={cn(
                    "grid size-9 place-items-center rounded-xl border border-seafoam-400/35 bg-seafoam-500/10 text-[#0A5C8A] transition-colors hover:bg-seafoam-500/20 disabled:opacity-50",
                  )}
                  aria-label={`Approve swap to ${swap.targetName}`}
                >
                  <Check className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={busyId === swap.id}
                  onClick={() => void decide(swap.id, "declined")}
                  className="grid size-9 place-items-center rounded-xl border border-[var(--hairline-strong)] text-[var(--fg-muted)] transition-colors hover:border-coral-400/50 hover:text-[#9B2A22] disabled:opacity-50"
                  aria-label={`Decline swap to ${swap.targetName}`}
                >
                  <X className="size-4" aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {decided.length > 0 ? (
        <div className="mt-5 border-t border-[var(--hairline-strong)] pt-4">
          <p className="flex items-center gap-1.5 text-[11.5px] text-[var(--fg-muted)] font-medium">
            <CalendarClock className="size-3.5" aria-hidden /> Recent decisions
          </p>
          <ul className="mt-2.5 space-y-1.5">
            {decided.map((swap) => (
              <li key={swap.id} className="flex items-center justify-between gap-3 text-[12px]">
                <span className="min-w-0 truncate text-[var(--fg-muted)]">
                  {swap.requesterName} → {swap.targetName} · {formatDate(swap.shiftDate)}
                </span>
                <StatusPill
                  className={
                    swap.status === "approved"
                      ? "border-seafoam-500/35 bg-seafoam-500/10 text-[#0A5C8A]"
                      : "border-coral-400/35 bg-coral-400/10 text-[#7A5200]"
                  }
                >
                  {swap.status === "approved" ? "Approved" : "Declined"}
                </StatusPill>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="mt-4 flex items-center gap-1.5 font-mono text-[10px] text-[var(--fg-muted)]">
        <Users className="size-3" aria-hidden />
        Overlap-safe: approval is rejected if the cover already has a clashing shift.
      </p>
    </section>
  );
}
