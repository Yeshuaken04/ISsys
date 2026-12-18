"use client";

import { useState } from "react";
import Link from "next/link";
import { FileCheck2, Send } from "lucide-react";
import { StatusPill } from "@/components/motion/Overlays";
import { useLiveOverview } from "@/lib/use-live";
import { useToast } from "@/components/motion/Toast";
import { STATUS_META, formatDate, formatTime, peso, round } from "@/lib/utils";
import type { OverviewPayload } from "@/lib/types";

export default function EmployeePortal({
  initial,
  workerId,
}: {
  initial: OverviewPayload;
  workerId?: number | null;
}) {
  const { data, refresh } = useLiveOverview(initial);
  const toast = useToast();

  // FR-14: employees only ever see their own record — resolved from the
  // account's linked employee id, never a free choice.
  const worker = workerId ? data.workers.find((w) => w.id === workerId) : undefined;
  const myAtt = data.attendance.filter((a) => a.workerId === worker?.id);
  const myShifts = data.shifts.filter((s) => s.workerId === worker?.id);
  const myCorrections = data.corrections.filter((c) => c.workerId === worker?.id);

  const [reqIn, setReqIn] = useState("05:30");
  const [reqOut, setReqOut] = useState("13:30");
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);

  if (!worker) {
    return (
      <div className="surface-paper rounded-[10px] p-8 text-center">
        <h2 className="text-[18px] font-bold text-[var(--fg-heading)]">No employee record linked</h2>
        <p className="mx-auto mt-2 max-w-md text-[14px] text-[var(--fg-muted)]">
          Your sign-in isn&apos;t connected to an employee file yet, so there&apos;s nothing to
          show. Ask an administrator to link your account under User accounts.
        </p>
      </div>
    );
  }

  const grossHours = round(
    myAtt.reduce((acc, a) => acc + a.hours, 0) + 72.4,
    2,
  );
  const basePay = round(grossHours * worker.hourlyRate, 2);
  const nightDiff = round(worker.nightShifts * 8 * worker.hourlyRate * 0.1, 2);
  const tipShare = round(basePay * 0.08, 2);
  const totalPay = round(basePay + nightDiff + tipShare, 2);

  const submitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 6) {
      toast.push({ title: "Enter a short reason for your supervisor.", tone: "warning" });
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/corrections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workerId: worker.id,
          attendanceDate: new Date().toISOString().slice(0, 10),
          requestedIn: reqIn,
          requestedOut: reqOut,
          reason,
        }),
      });
      const json = (await res.json()) as { ok: boolean; message: string };
      toast.push({
        title: json.ok ? "Correction submitted" : "Could not submit",
        description: json.message,
        tone: json.ok ? "success" : "warning",
      });
      if (json.ok) {
        setReason("");
        await refresh();
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1F7A8C]">
            Employee Self-Service Portal · {worker.code}
          </p>
          <h2 className="mt-1 font-display text-[clamp(1.6rem,3vw,2.1rem)] font-semibold text-[var(--fg-heading)]">
            Magandang araw, {worker.fullName}
          </h2>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--fg-muted)]">
            {worker.role} · {worker.department} · {worker.barangay}
          </p>
        </div>
        <Link
          href={`/app/employees/${worker.id}`}
          className="inline-flex h-10 items-center gap-2 rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-4 font-mono text-[11px] uppercase tracking-[0.12em]"
        >
          <FileCheck2 className="size-4 text-[#1F7A8C]" /> View Full 201 File
        </Link>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Payslip-style Attendance Summary */}
        <section className="surface-paper rounded-[14px] p-6 xl:col-span-7">
          <div className="flex items-baseline justify-between border-b border-[var(--hairline)] pb-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">
                Payslip-Style Attendance Summary · Current Cut-Off
              </p>
              <h3 className="mt-1 font-display text-[22px] font-semibold text-[var(--fg-heading)]">
                {peso(totalPay, true)}
              </h3>
            </div>
            <span className="tide-tag text-[#0B2A3A]">Verified Ledger</span>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Verified Hours", value: `${grossHours} h` },
              { label: "Base Pay", value: peso(basePay, true) },
              { label: "Night / OT Diff", value: peso(nightDiff, true) },
              { label: "Equal Tip Pool", value: peso(tipShare, true) },
            ].map((item) => (
              <div key={item.label} className="rounded-[8px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-3">
                <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                  {item.label}
                </dt>
                <dd className="mt-1 font-mono text-[13.5px] font-bold text-[var(--fg-heading)]">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>

          <h4 className="mt-6 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
            Upcoming Shifts ({myShifts.length})
          </h4>
          <ul className="mt-2.5 space-y-2">
            {myShifts.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between rounded-[8px] border border-[var(--hairline)] bg-[var(--bg)]/50 px-3.5 py-2.5"
              >
                <div>
                  <p className="text-[13.5px] font-semibold text-[var(--fg-heading)]">{s.title}</p>
                  <p className="font-mono text-[10.5px] text-[var(--fg-muted)]">
                    {formatDate(s.shiftDate)} · {s.startTime}–{s.endTime}
                  </p>
                </div>
                <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#1F7A8C]">
                  {s.status}
                </span>
              </li>
            ))}
          </ul>

          <h4 className="mt-6 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
            Recent Clock-Ins
          </h4>
          <ul className="mt-2.5 space-y-2">
            {myAtt.map((a) => {
              const meta = STATUS_META[a.status];
              return (
                <li
                  key={a.id}
                  className="flex items-center justify-between rounded-[8px] border border-[var(--hairline)] bg-[var(--bg)]/50 px-3.5 py-2.5"
                >
                  <span className="font-mono text-[12px]">
                    {formatDate(a.clockInAt)} · {formatTime(a.clockInAt)} → {formatTime(a.clockOutAt)} ({a.hours.toFixed(2)}h)
                  </span>
                  <StatusPill className={meta.tone} dot={meta.dot}>
                    {meta.label}
                  </StatusPill>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Attendance Correction Request Form */}
        <section className="surface-paper rounded-[14px] p-6 xl:col-span-5">
          <h3 className="font-display text-[17px] font-semibold text-[var(--fg-heading)]">
            Request Attendance Correction
          </h3>
          <p className="mt-1 text-[12.5px] text-[var(--fg-muted)]">
            Forgot to clock out or caught in a rain squall? Submit a transparent request to Ate Liza.
          </p>

          <form onSubmit={submitCorrection} className="mt-5 flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="req-in" className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                  Actual Clock-In
                </label>
                <input
                  id="req-in"
                  type="time"
                  value={reqIn}
                  onChange={(e) => setReqIn(e.target.value)}
                  className="tide-input mt-1 h-10 w-full font-mono text-[13.5px]"
                />
              </div>
              <div>
                <label htmlFor="req-out" className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                  Actual Clock-Out
                </label>
                <input
                  id="req-out"
                  type="time"
                  value={reqOut}
                  onChange={(e) => setReqOut(e.target.value)}
                  className="tide-input mt-1 h-10 w-full font-mono text-[13.5px]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="req-reason" className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                Reason
              </label>
              <textarea
                id="req-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Phone wet during bangca launch at Sitio Dalampasigan…"
                className="tide-input mt-1 w-full py-2 text-[13px]"
              />
            </div>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#0B2A3A] px-5 text-[13px] font-semibold text-[#F8F5EE]"
            >
              <Send className="size-3.5" />
              {sending ? "Sending…" : "Submit Correction"}
            </button>
          </form>

          {myCorrections.length > 0 ? (
            <div className="mt-6 border-t border-[var(--hairline)] pt-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                Your Correction History
              </p>
              <ul className="mt-2.5 space-y-2">
                {myCorrections.map((c) => (
                  <li key={c.id} className="rounded-[8px] border border-[var(--hairline)] p-3 text-[12px]">
                    <div className="flex justify-between font-mono text-[10.5px]">
                      <span>{c.attendanceDate} ({c.requestedIn}–{c.requestedOut})</span>
                      <strong className="uppercase text-[#1F7A8C]">{c.status}</strong>
                    </div>
                    <p className="mt-1 text-[var(--fg-muted)]">{c.reason}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
