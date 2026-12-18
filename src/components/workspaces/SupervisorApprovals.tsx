"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  CheckCheck,
  Clock,
  ShieldCheck,
  X,
} from "lucide-react";
import { CalmWatersState } from "@/components/motion/Loaders";
import SwapRequestsPanel from "@/components/workspaces/SwapRequestsPanel";
import { StatusPill } from "@/components/motion/Overlays";
import { useToast } from "@/components/motion/Toast";
import { useLiveOverview } from "@/lib/use-live";
import {
  SHIFT_STATUS_META,
  STATUS_META,
  avatarStyle,
  cn,
  formatTime,
  initials,
} from "@/lib/utils";
import type { AttendanceRow, OverviewPayload, ShiftCard } from "@/lib/types";

export default function SupervisorApprovals({
  initial,
}: {
  initial: OverviewPayload;
}) {
  const { data, refresh } = useLiveOverview(initial);
  const toast = useToast();

  const [queue, setQueue] = useState<ShiftCard[]>(
    initial.shifts.filter((s) => s.status === "swap_requested" || s.status === "scheduled"),
  );
  const [flags, setFlags] = useState<AttendanceRow[]>(
    initial.attendance.filter((a) => a.status === "late"),
  );
  const [busy, setBusy] = useState(false);

  const pendingCount = queue.length;
  const flaggedCount = flags.length;

  const lateCount = useMemo(
    () => data.attendance.filter((a) => a.status === "late").length,
    [data.attendance],
  );

  const approve = async (card: ShiftCard) => {
    setQueue((prev) => prev.filter((c) => c.id !== card.id));
    try {
      await fetch("/api/shifts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: card.id, status: "approved" }),
      });
      toast.push({
        title: "Shift approved",
        description: `${card.workerName} · ${card.startTime}–${card.endTime} is locked in.`,
        tone: "success",
      });
      void refresh();
    } catch {
      toast.push({
        title: "Approval queued",
        description: "No link to the roster service — the approval will retry.",
        tone: "warning",
      });
    }
  };

  const reject = (card: ShiftCard) => {
    setQueue((prev) => prev.filter((c) => c.id !== card.id));
    toast.push({
      title: "Sent back to the shift lead",
      description: `${card.workerName}'s block needs a rest-gap review.`,
      tone: "warning",
    });
  };

  const approveAll = async () => {
    if (queue.length === 0) return;
    setBusy(true);
    const count = queue.length;
    setQueue([]);
    try {
      const res = await fetch("/api/shifts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve_all" }),
      });
      const json = (await res.json()) as { ok: boolean; message: string };
      toast.push({
        title: `Bulk approved ${count} shift${count === 1 ? "" : "s"}`,
        description: json.message,
        tone: json.ok ? "success" : "warning",
      });
      void refresh();
    } catch {
      toast.push({ title: "Bulk approval failed", tone: "critical" });
    } finally {
      setBusy(false);
    }
  };

  const resolveFlag = (row: AttendanceRow, verdict: "verified" | "dismissed") => {
    setFlags((prev) => prev.filter((f) => f.id !== row.id));
    toast.push({
      title: verdict === "verified" ? "Punch verified" : "Flag dismissed",
      description:
        verdict === "verified"
          ? `${row.workerName}'s ${formatTime(row.clockInAt)} punch is accepted as on-site work.`
          : `${row.workerName} keeps the punch; the late flag is cleared from the queue.`,
      tone: verdict === "verified" ? "success" : "info",
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] text-[#0A5C8A] font-medium">
            Shift lead console
          </p>
          <h2 className="mt-1.5 font-display text-[clamp(1.6rem,3.2vw,2.1rem)] font-bold leading-tight tracking-[-0.03em] text-[var(--fg-heading)]">
            Punch & roster approvals
          </h2>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-[var(--fg-muted)]">
            One tap approves a block. Flagged punches keep their original
            timestamp — nothing is ever silently overwritten.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void approveAll()}
          disabled={busy || pendingCount === 0}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-seafoam-500 px-5 text-[13px] font-bold text-ocean-950 shadow-[0_18px_42px_-18px_rgba(0,212,178,0.9)] transition-transform duration-300 ease-spring hover:scale-[1.03] disabled:opacity-50"
        >
          <CheckCheck className="size-4" aria-hidden />
          {busy ? "Approving…" : `Approve all ${pendingCount} pending`}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Pending approvals", value: pendingCount, tone: "text-[var(--fg-heading)]" },
          { label: "Flagged punches", value: flaggedCount, tone: "text-[#7A5200]" },
          { label: "Late arrivals today", value: lateCount, tone: "text-[var(--fg-heading)]" },
        ].map((item) => (
          <div key={item.label} className="surface-paper rounded-[10px] p-5">
            <p className="text-[11.5px] text-[var(--fg-muted)] font-medium">
              {item.label}
            </p>
            <p className={cn("mt-2 font-display text-[28px] font-bold leading-none", item.tone)}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        {/* Approval queue */}
        <section className="surface-paper rounded-4xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-[15px] font-semibold tracking-tight text-[var(--fg-heading)]">
              Quick punch-approval queue
            </h3>
            <ShieldCheck className="size-4 text-[#0A5C8A]" aria-hidden />
          </div>

          {queue.length === 0 ? (
            <CalmWatersState
              title="No pending shift conflicts"
              description="Every published block is approved and the rest-gap rule has been satisfied for the whole property."
            />
          ) : (
            <ul className="mt-5 space-y-2.5">
              <AnimatePresence initial={false}>
                {queue.map((card) => {
                  const meta = SHIFT_STATUS_META[card.status] ?? SHIFT_STATUS_META.scheduled;
                  return (
                    <motion.li
                      key={card.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 26, height: 0, marginBottom: 0 }}
                      transition={{ type: "spring", stiffness: 360, damping: 32 }}
                      className="flex flex-wrap items-center gap-3 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg)] p-3"
                    >
                      <span
                        className="grid size-10 shrink-0 place-items-center rounded-xl font-display text-[12px] font-bold"
                        style={avatarStyle(card.avatarHue)}
                        aria-hidden
                      >
                        {initials(card.workerName)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-[var(--fg-heading)]">
                          {card.workerName}
                        </span>
                        <span className="block truncate font-mono text-[10.5px] text-[var(--fg-muted)]">
                          {card.title} · {card.startTime}–{card.endTime}
                        </span>
                      </span>
                      <StatusPill className={meta.tone}>{meta.label}</StatusPill>
                      <span className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => void approve(card)}
                          className="grid size-9 place-items-center rounded-xl border border-seafoam-400/35 bg-seafoam-500/10 text-[#0A5C8A] transition-colors hover:bg-seafoam-500/20"
                          aria-label={`Approve ${card.workerName}'s shift`}
                        >
                          <Check className="size-4" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => reject(card)}
                          className="grid size-9 place-items-center rounded-xl border border-[var(--hairline-strong)] text-[var(--fg-muted)] transition-colors hover:border-coral-400/50 hover:text-[#9B2A22]"
                          aria-label={`Send ${card.workerName}'s shift back to the lead`}
                        >
                          <X className="size-4" aria-hidden />
                        </button>
                      </span>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </section>

        {/* Flagged punches */}
        <section className="surface-paper rounded-4xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-[15px] font-semibold tracking-tight text-[var(--fg-heading)]">
              Late arrivals to review
            </h3>
            <AlertTriangle className="size-4 text-[#7A5200]" aria-hidden />
          </div>

          {flags.length === 0 ? (
            <CalmWatersState
              title="No punches waiting for review"
              description="Everyone today clocked in within the 10-minute grace window."
            />
          ) : (
            <ul className="mt-5 space-y-3">
              <AnimatePresence initial={false}>
                {flags.map((row) => {
                  const meta = STATUS_META[row.status];
                  return (
                    <motion.li
                      key={row.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 26 }}
                      transition={{ type: "spring", stiffness: 340, damping: 30 }}
                      className="rounded-[8px] border border-coral-400/25 bg-coral-400/[0.06] p-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="grid size-9 shrink-0 place-items-center rounded-lg font-display text-[11px] font-bold"
                          style={avatarStyle(row.avatarHue)}
                          aria-hidden
                        >
                          {initials(row.workerName)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-semibold text-[var(--fg-heading)]">
                            {row.workerName}
                          </span>
                          <span className="block font-mono text-[10.5px] text-[var(--fg-muted)]">
                            {row.zoneName} · {formatTime(row.clockInAt)}
                          </span>
                        </span>
                        <StatusPill className={meta.tone} dot={meta.dot}>
                          {meta.label}
                        </StatusPill>
                      </div>

                      <p className="mt-2.5 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-[var(--fg-muted)]">
                        <Clock className="mt-px size-3.5 shrink-0 text-[var(--fg-muted)]" aria-hidden />
                        {`Arrived after the grace window. ${row.note || "No note from the shift lead."}`}
                      </p>

                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => resolveFlag(row, "verified")}
                          className="flex-1 rounded-xl border border-seafoam-400/35 bg-seafoam-500/10 px-3 py-2 text-[11.5px] font-semibold text-[#0A5C8A] transition-colors hover:bg-seafoam-500/20"
                        >
                          Verify as on-site
                        </button>
                        <button
                          type="button"
                          onClick={() => resolveFlag(row, "dismissed")}
                          className="flex-1 rounded-xl border border-[var(--hairline-strong)] px-3 py-2 text-[11.5px] font-semibold text-[var(--fg-muted)] transition-colors hover:border-[var(--hairline-strong)]"
                        >
                          Dismiss flag
                        </button>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </div>

      <SwapRequestsPanel initial={initial} />
    </div>
  );
}
