"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeCheck,
  Check,
  Clock,
  Download,
  MapPin,
  Printer,
  RotateCcw,
  X,
} from "lucide-react";
import { CalmWatersState } from "@/components/motion/Loaders";
import { StatusPill } from "@/components/motion/Overlays";
import { useToast } from "@/components/motion/Toast";
import { useLiveOverview } from "@/lib/use-live";
import { avatarStyle, cn, initials, seededQr } from "@/lib/utils";
import type { OverviewPayload, PendingRegistration } from "@/lib/types";

type Decision = "approve" | "changes" | "reject";

const STATUS_TONE: Record<PendingRegistration["status"], { cls: string; dot: string; label: string }> = {
  pending: { cls: "bg-[#C9AF82]/25 text-[#5A4426] dark:text-[#EFE3CC] border-[#A98B5B]/45", dot: "bg-[#A98B5B]", label: "pending" },
  changes_requested: { cls: "bg-[#1F7A8C]/16 text-[#0B2A3A] dark:text-[#9BC4D3] border-[#1F7A8C]/40", dot: "bg-[#1F7A8C]", label: "changes requested" },
  approved: { cls: "bg-[#7FC8B5]/20 text-[#14473A] dark:text-[#B2E2D5] border-[#2A7A68]/35", dot: "bg-[#2A7A68]", label: "approved" },
  rejected: { cls: "bg-[#FF6B4A]/15 text-[#9E2E16] dark:text-[#FFC1B3] border-[#C73E20]/40", dot: "bg-[#E04E2E]", label: "rejected" },
};

function QrBadge({ code, name, role }: { code: string; name: string; role: string }) {
  const cells = useMemo(() => seededQr(code, 25), [code]);
  return (
    <div className="mx-auto w-[220px] rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--foam)] p-4 text-center shadow-tide">
      <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#1F7A8C]">
        AVEN Digital ID
      </p>
      <svg viewBox="0 0 25 25" className="mx-auto mt-2 h-[168px] w-[168px]" role="img" aria-label={`QR badge for ${name}`}>
        {cells.map((row, y) =>
          row.map((on, x) =>
            on ? (
              <rect
                key={`${x}-${y}`}
                x={x}
                y={y}
                width={1.02}
                height={1.02}
                className="fill-[#0B2A3A]"
              />
            ) : null,
          ),
        )}
      </svg>
      <p className="maskable mt-2 font-display text-[15px] font-bold text-[var(--fg-heading)]">{name}</p>
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
        {role} · {code}
      </p>
      <p className="mt-1 font-mono text-[8.5px] uppercase tracking-[0.16em] text-[#FF6B4A]">
        Tide tag · Brgy. Look
      </p>
    </div>
  );
}

export default function RegistrationsWorkspace({ initial }: { initial: OverviewPayload }) {
  const { data, refresh } = useLiveOverview(initial);
  const toast = useToast();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [badge, setBadge] = useState<{ code: string; name: string; role: string } | null>(null);

  const regs = data.registrations ?? [];
  const pending = regs.filter((r) => r.status === "pending" || r.status === "changes_requested");
  const reviewed = regs.filter((r) => r.status === "approved" || r.status === "rejected");
  const selected = regs.find((r) => r.id === selectedId) ?? null;

  const decide = async (decision: Decision) => {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await fetch("/api/registrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selected.id, decision, note }),
      });
      const json = (await res.json()) as { ok: boolean; message: string; employeeCode?: string };
      if (!res.ok || !json.ok) throw new Error(json.message);
      toast.push({
        title:
          decision === "approve"
            ? "Employee activated"
            : decision === "changes"
              ? "Changes requested"
              : "Application rejected",
        description: json.message,
        tone: decision === "approve" ? "success" : "info",
      });
      if (decision === "approve" && json.employeeCode) {
        setBadge({ code: json.employeeCode, name: selected.fullName, role: selected.role });
      }
      setSelectedId(null);
      setNote("");
      void refresh();
    } catch (err) {
      toast.push({
        title: "Review failed",
        description: err instanceof Error ? err.message : "Try again.",
        tone: "warning",
      });
    } finally {
      setBusy(false);
    }
  };

  const downloadBadgePng = () => {
    if (!badge) return;
    const svg = document.getElementById("badge-svg");
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 440;
      canvas.height = 560;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#F8F5EE";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 60, 40, 320, 320);
      ctx.fillStyle = "#0B2A3A";
      ctx.font = "bold 22px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(badge.name, 220, 400);
      ctx.font = "12px monospace";
      ctx.fillStyle = "#1F7A8C";
      ctx.fillText(`${badge.role} · ${badge.code}`, 220, 428);
      const a = document.createElement("a");
      a.download = `${badge.code}-badge.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
  };

  if (!regs.length) {
    return <CalmWatersState title="No registrations yet" description="Invite links will appear here once applicants submit." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1F7A8C]">
            Self-registration queue · RA 10173 consent on file
          </p>
          <h2 className="mt-1 font-display text-[clamp(1.6rem,3vw,2.1rem)] font-semibold text-[var(--fg-heading)]">
            Applicant approvals
          </h2>
        </div>
        <p className="font-mono text-[11px] text-[var(--fg-muted)]">
          {pending.length} awaiting review · {reviewed.length} decided
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        {/* Queue table */}
        <div className="surface-paper overflow-hidden rounded-[12px]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--hairline)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">Role · Zone</th>
                  <th className="px-4 py-3">Barangay</th>
                  <th className="px-4 py-3">Consents</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {regs.map((r) => (
                  <tr
                    key={r.id}
                    className={cn(
                      "cursor-pointer border-b border-[var(--hairline)]/60 transition-colors hover:bg-[#1F7A8C]/5",
                      selectedId === r.id && "bg-[#1F7A8C]/8",
                    )}
                    onClick={() => {
                      setSelectedId(r.id);
                      setNote(r.reviewerNote && r.status !== "pending" ? r.reviewerNote : "");
                    }}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="grid size-8 shrink-0 place-items-center rounded-[4px] font-display text-[11px] font-bold"
                          style={avatarStyle(200 + (r.id * 37) % 80)}
                        >
                          {initials(r.fullName)}
                        </span>
                        <div>
                          <p className="maskable font-semibold text-[var(--fg-heading)]">{r.fullName}</p>
                          <p className="maskable font-mono text-[10px] text-[var(--fg-muted)]">{r.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-[var(--fg)]">{r.role}</p>
                      <p className="font-mono text-[10px] text-[var(--fg-muted)]">{r.department}</p>
                    </td>
                    <td className="maskable px-4 py-3 text-[var(--fg-muted)]">{r.barangay}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {r.dataConsent ? <BadgeCheck className="size-3.5 text-[#2A7A68]" aria-label="data consent" /> : <X className="size-3.5 text-[#FF6B4A]" aria-label="no data consent" />}
                        {r.photoConsent ? <BadgeCheck className="size-3.5 text-[#2A7A68]" aria-label="photo consent" /> : <X className="size-3.5 text-[#FF6B4A]" aria-label="no photo consent" />}
                        {r.sensitiveConsent ? <BadgeCheck className="size-3.5 text-[#2A7A68]" aria-label="sensitive consent" /> : null}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill className={STATUS_TONE[r.status].cls} dot={STATUS_TONE[r.status].dot}>
                        {STATUS_TONE[r.status].label}
                      </StatusPill>
                      {r.employeeCode ? (
                        <p className="mt-1 font-mono text-[10px] font-semibold text-[#1F7A8C]">{r.employeeCode}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[10px] text-[var(--fg-muted)]">
                      <Clock className="mr-1 inline size-3" aria-hidden />
                      {new Date(r.submittedAt).toLocaleDateString("en-PH", { month: "short", day: "numeric" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Review panel */}
        <div className="surface-paper h-fit rounded-[12px] p-5">
          <AnimatePresence mode="wait">
            {selected ? (
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24 }}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="grid size-12 place-items-center rounded-[6px] font-display text-[16px] font-bold"
                    style={avatarStyle(200 + (selected.id * 37) % 80)}
                  >
                    {initials(selected.fullName)}
                  </span>
                  <div>
                    <p className="maskable font-display text-[17px] font-bold text-[var(--fg-heading)]">
                      {selected.fullName}
                    </p>
                    <p className="maskable font-mono text-[10.5px] text-[var(--fg-muted)]">
                      {selected.phone} · {selected.email}
                    </p>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-[12.5px]">
                  <div><dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">Role</dt><dd className="maskable mt-0.5 text-[var(--fg)]">{selected.role}</dd></div>
                  <div><dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">Department</dt><dd className="maskable mt-0.5 text-[var(--fg)]">{selected.department}</dd></div>
                  <div><dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">Barangay</dt><dd className="maskable mt-0.5 flex items-center gap-1 text-[var(--fg)]"><MapPin className="size-3 text-[#1F7A8C]" />{selected.barangay}</dd></div>
                  <div><dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">Emergency</dt><dd className="maskable mt-0.5 text-[var(--fg)]">{selected.emergencyContact || "—"}</dd></div>
                </dl>

                {selected.certifications.length ? (
                  <div className="mt-3">
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">Certifications</p>
                    <ul className="mt-1 space-y-0.5 text-[12px] text-[var(--fg)]">
                      {selected.certifications.map((c) => <li key={c}>· {c}</li>)}
                    </ul>
                  </div>
                ) : null}

                <div className="mt-4 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-3">
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                    Consent record · notice {selected.privacyNoticeVersion}
                  </p>
                  <ul className="mt-1.5 space-y-1 text-[11.5px]">
                    <li className="flex items-center gap-1.5 text-[var(--fg)]">
                      {selected.dataConsent ? <Check className="size-3 text-[#2A7A68]" /> : <X className="size-3 text-[#FF6B4A]" />}
                      Data processing (required)
                    </li>
                    <li className="flex items-center gap-1.5 text-[var(--fg)]">
                      {selected.photoConsent ? <Check className="size-3 text-[#2A7A68]" /> : <X className="size-3 text-[#FF6B4A]" />}
                      Photo &amp; badge use
                    </li>
                    <li className="flex items-center gap-1.5 text-[var(--fg)]">
                      {selected.sensitiveConsent ? <Check className="size-3 text-[#2A7A68]" /> : <X className="size-3 text-[#FF6B4A]" />}
                      Sensitive fields (SSS / PhilHealth / TIN)
                    </li>
                  </ul>
                </div>

                {(selected.status === "pending" || selected.status === "changes_requested") ? (
                  <>
                    <label className="mt-4 block">
                      <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                        Reviewer note {selected.status === "changes_requested" && !note ? "(required to request changes)" : "(optional)"}
                      </span>
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        rows={2}
                        className="mt-1 w-full rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 text-[12.5px] text-[var(--fg)] outline-none focus:border-[#1F7A8C]"
                        placeholder="e.g. Please attach barangay clearance…"
                      />
                    </label>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void decide("approve")}
                        className="rounded-[8px] bg-[#2A7A68] px-3 py-2.5 text-[12.5px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busy || !note.trim()}
                        onClick={() => void decide("changes")}
                        className="rounded-[8px] border border-[#1F7A8C] px-3 py-2.5 text-[12.5px] font-bold text-[#1F7A8C] transition-colors hover:bg-[#1F7A8C]/10 disabled:opacity-40"
                      >
                        Ask changes
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void decide("reject")}
                        className="rounded-[8px] border border-[#FF6B4A] px-3 py-2.5 text-[12.5px] font-bold text-[#C73E20] transition-colors hover:bg-[#FF6B4A]/10 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="mt-4 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-3">
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">Decision</p>
                    <p className="maskable mt-1 text-[12.5px] text-[var(--fg)]">{selected.reviewerNote || "—"}</p>
                    {selected.employeeCode ? (
                      <button
                        type="button"
                        onClick={() => setBadge({ code: selected.employeeCode!, name: selected.fullName, role: selected.role })}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--hairline-strong)] px-3 py-1.5 font-mono text-[10.5px] text-[var(--fg)] hover:border-[#1F7A8C]"
                      >
                        <RotateCcw className="size-3" /> View QR badge · {selected.employeeCode}
                      </button>
                    ) : null}
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.p
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-10 text-center text-[13px] text-[var(--fg-muted)]"
              >
                Select an application to review it side-by-side.
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Badge modal */}
      <AnimatePresence>
        {badge ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] grid place-items-center bg-[#0B2A3A]/55 p-4 backdrop-blur-xs"
            onClick={() => setBadge(null)}
          >
            <motion.div
              initial={{ scale: 0.94, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 12 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="surface-paper w-full max-w-sm rounded-[14px] p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1F7A8C]">
                  Employee activated
                </p>
                <button type="button" onClick={() => setBadge(null)} className="rounded-[4px] border border-[var(--hairline)] p-1" aria-label="Close badge">
                  <X className="size-3.5" />
                </button>
              </div>
              <div className="mt-4" id="badge-card">
                <QrBadge code={badge.code} name={badge.name} role={badge.role} />
              </div>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[#0B2A3A] px-3 py-2.5 text-[12.5px] font-bold text-[#F8F5EE] hover:opacity-90"
                >
                  <Printer className="size-4" /> Print badge
                </button>
                <button
                  type="button"
                  onClick={downloadBadgePng}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--hairline-strong)] px-3 py-2.5 text-[12.5px] font-bold text-[var(--fg)] hover:border-[#1F7A8C]"
                >
                  <Download className="size-4" /> PNG
                </button>
              </div>
              <p className="mt-3 text-center font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                Mock invite email sent · badge regenerates from employee code
              </p>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
