"use client";

import { useMemo, useState } from "react";
import {
  BadgeCheck,
  Download,
  EyeOff,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";
import { StatusPill } from "@/components/motion/Overlays";
import { useToast } from "@/components/motion/Toast";
import { useLiveOverview } from "@/lib/use-live";
import { usePreferences } from "@/lib/i18n";
import { cn, formatDate } from "@/lib/utils";
import type {
  AuditEntry,
  ConsentRecord,
  DataSubjectRequest,
  OverviewPayload,
} from "@/lib/types";

const KIND_LABEL: Record<ConsentRecord["kind"], string> = {
  data_processing: "Data processing",
  photo_use: "Photo & badge use",
  sensitive_fields: "Sensitive fields",
  marketing: "Communications",
};

const AUDIT_TONE: Record<AuditEntry["action"], string> = {
  view: "bg-[#0B2A3A]/8 text-[#39505C] dark:text-[#B8CED6] border-[#0B2A3A]/20",
  create: "bg-[#1F7A8C]/16 text-[#0B2A3A] dark:text-[#9BC4D3] border-[#1F7A8C]/40",
  edit: "bg-[#C9AF82]/25 text-[#5A4426] dark:text-[#EFE3CC] border-[#A98B5B]/45",
  delete: "bg-[#FF6B4A]/15 text-[#9E2E16] dark:text-[#FFC1B3] border-[#C73E20]/40",
  gate_override: "bg-[#C9AF82]/25 text-[#5A4426] dark:text-[#EFE3CC] border-[#A98B5B]/45",
  settings: "bg-[#C9AF82]/25 text-[#5A4426] dark:text-[#EFE3CC] border-[#A98B5B]/45",
  user_admin: "bg-[#1F7A8C]/16 text-[#0B2A3A] dark:text-[#9BC4D3] border-[#1F7A8C]/40",
  login: "bg-[#1E8E5A]/15 text-[#146B43] dark:text-[#9BE3C0] border-[#1E8E5A]/35",
  import: "bg-[#7FC8B5]/20 text-[#14473A] dark:text-[#B2E2D5] border-[#2A7A68]/35",
  export: "bg-[#1F7A8C]/16 text-[#0B2A3A] dark:text-[#9BC4D3] border-[#1F7A8C]/40",
  approve: "bg-[#7FC8B5]/20 text-[#14473A] dark:text-[#B2E2D5] border-[#2A7A68]/35",
  reject: "bg-[#FF6B4A]/15 text-[#9E2E16] dark:text-[#FFC1B3] border-[#C73E20]/40",
  consent_withdraw: "bg-[#FF6B4A]/15 text-[#9E2E16] dark:text-[#FFC1B3] border-[#C73E20]/40",
  punch: "bg-[#7FC8B5]/20 text-[#14473A] dark:text-[#B2E2D5] border-[#2A7A68]/35",
};

const DSR_TONE: Record<DataSubjectRequest["status"], string> = {
  received: "bg-[#C9AF82]/25 text-[#5A4426] dark:text-[#EFE3CC] border-[#A98B5B]/45",
  in_review: "bg-[#1F7A8C]/16 text-[#0B2A3A] dark:text-[#9BC4D3] border-[#1F7A8C]/40",
  fulfilled: "bg-[#7FC8B5]/20 text-[#14473A] dark:text-[#B2E2D5] border-[#2A7A68]/35",
  rejected: "bg-[#FF6B4A]/15 text-[#9E2E16] dark:text-[#FFC1B3] border-[#C73E20]/40",
};

export default function PrivacyWorkspace({ initial }: { initial: OverviewPayload }) {
  const { data, refresh } = useLiveOverview(initial);
  const toast = useToast();
  const { maskMode, setMaskMode } = usePreferences();

  const privacy = data.privacy;
  const [dsrWorker, setDsrWorker] = useState<number>(data.workers[0]?.id ?? 1);
  const [dsrKind, setDsrKind] = useState<DataSubjectRequest["kind"]>("access");
  const [dsrDetail, setDsrDetail] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const activeConsents = useMemo(
    () => privacy.consents.filter((c) => !c.withdrawnAt),
    [privacy.consents],
  );
  const withdrawn = useMemo(
    () => privacy.consents.filter((c) => c.withdrawnAt),
    [privacy.consents],
  );

  const post = async (payload: Record<string, unknown>, okMsg: string) => {
    const res = await fetch("/api/privacy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { ok: boolean; message?: string };
    if (!res.ok || !json.ok) throw new Error(json.message ?? "Request failed");
    toast.push({ title: "Privacy center", description: okMsg, tone: "success" });
    void refresh();
  };

  const withdraw = async (c: ConsentRecord) => {
    setBusyId(c.id);
    try {
      await post({ action: "withdraw_consent", consentId: c.id }, `${KIND_LABEL[c.kind]} consent withdrawn for ${c.workerName}.`);
    } catch (e) {
      toast.push({ title: "Could not withdraw", description: e instanceof Error ? e.message : "Try again.", tone: "warning" });
    } finally {
      setBusyId(null);
    }
  };

  const setDsr = async (id: number, status: DataSubjectRequest["status"]) => {
    setBusyId(id);
    try {
      await post({ action: "update_dsr", id, status }, `Request #${id} marked ${status.replace("_", " ")}.`);
    } catch (e) {
      toast.push({ title: "Update failed", description: e instanceof Error ? e.message : "Try again.", tone: "warning" });
    } finally {
      setBusyId(null);
    }
  };

  const submitDsr = async () => {
    if (!dsrDetail.trim()) return;
    try {
      await post(
        { action: "create_dsr", workerId: dsrWorker, kind: dsrKind, detail: dsrDetail },
        "Data-subject request filed — due within 15 days.",
      );
      setDsrDetail("");
    } catch (e) {
      toast.push({ title: "Request failed", description: e instanceof Error ? e.message : "Try again.", tone: "warning" });
    }
  };

  const exportAuditCsv = () => {
    const header = "id,created_at,actor,action,entity,entity_id,detail";
    const rows = privacy.auditLog.map((a) =>
      [a.id, a.createdAt, a.actor, a.action, a.entity, a.entityId, `"${a.detail.replace(/"/g, '""')}"`].join(","),
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `is-system-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1F7A8C]">
          RA 10173-aligned · checklist, not legal advice
        </p>
        <h2 className="mt-1 font-display text-[clamp(1.6rem,3vw,2.1rem)] font-semibold text-[var(--fg-heading)]">
          Data Privacy Center
        </h2>
      </div>

      {/* Top row: Mask Mode + notice/DPO */}
      <div className="grid gap-4 lg:grid-cols-3">
        <button
          type="button"
          onClick={() => setMaskMode(!maskMode)}
          aria-pressed={maskMode}
          className={cn(
            "surface-paper flex items-center gap-4 rounded-[12px] p-5 text-left transition-colors",
            maskMode && "ring-2 ring-[#FF6B4A]/60",
          )}
        >
          <span className={cn("grid size-11 place-items-center rounded-[8px] border", maskMode ? "border-[#FF6B4A] bg-[#FF6B4A]/12 text-[#C73E20]" : "border-[var(--hairline-strong)] text-[var(--fg-muted)]")}>
            <EyeOff className="size-5" strokeWidth={1.6} />
          </span>
          <span>
            <span className="block font-display text-[15px] font-bold text-[var(--fg-heading)]">
              Presentation Mask Mode {maskMode ? "· ON" : ""}
            </span>
            <span className="block text-[12px] text-[var(--fg-muted)]">
              {maskMode
                ? "Names, IDs and photos are blurred across the app."
                : "Blur names, IDs and photos for demos and screenshots."}
            </span>
          </span>
        </button>

        <div className="surface-paper rounded-[12px] p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--fg-muted)]">Privacy notice</p>
          <p className="mt-1.5 font-display text-[16px] font-bold text-[var(--fg-heading)]">
            Version {privacy.noticeVersion} · published
          </p>
          <p className="mt-1 text-[12px] text-[var(--fg-muted)]">
            Covers attendance data, photos, certifications and payroll-style summaries.
          </p>
        </div>

        <div className="surface-paper rounded-[12px] p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--fg-muted)]">Data Protection Officer</p>
          <p className="maskable mt-1.5 font-display text-[15px] font-bold text-[var(--fg-heading)]">{privacy.dpoContact}</p>
          <p className="mt-1 text-[12px] text-[var(--fg-muted)]">
            Responds to access, rectification and erasure requests within 15 days.
          </p>
        </div>
      </div>

      {/* Consent records */}
      <section className="surface-paper rounded-[12px] p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-[17px] font-bold text-[var(--fg-heading)]">Consent records</h3>
            <p className="text-[12px] text-[var(--fg-muted)]">
              {activeConsents.length} active · {withdrawn.length} withdrawn — withdrawal hides photos &amp; optional data instantly.
            </p>
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-[var(--hairline)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                <th className="py-2.5 pr-4">Worker</th>
                <th className="py-2.5 pr-4">Consent</th>
                <th className="py-2.5 pr-4">Version</th>
                <th className="py-2.5 pr-4">Granted</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5" />
              </tr>
            </thead>
            <tbody>
              {privacy.consents.map((c) => (
                <tr key={c.id} className="border-b border-[var(--hairline)]/60">
                  <td className="maskable py-2.5 pr-4 font-semibold text-[var(--fg-heading)]">{c.workerName}</td>
                  <td className="py-2.5 pr-4 text-[var(--fg)]">{KIND_LABEL[c.kind]}</td>
                  <td className="py-2.5 pr-4 font-mono text-[11px] text-[var(--fg-muted)]">{c.version}</td>
                  <td className="maskable py-2.5 pr-4 font-mono text-[11px] text-[var(--fg-muted)]">{formatDate(c.grantedAt)}</td>
                  <td className="py-2.5 pr-4">
                    {c.withdrawnAt ? (
                      <StatusPill className="border-[#C73E20]/40 bg-[#FF6B4A]/15 text-[#9E2E16] dark:text-[#FFC1B3]" dot="bg-[#E04E2E]">
                        withdrawn {formatDate(c.withdrawnAt)}
                      </StatusPill>
                    ) : (
                      <StatusPill className="border-[#2A7A68]/35 bg-[#7FC8B5]/20 text-[#14473A] dark:text-[#B2E2D5]" dot="bg-[#2A7A68]">
                        active
                      </StatusPill>
                    )}
                  </td>
                  <td className="py-2.5 text-right">
                    {!c.withdrawnAt ? (
                      <button
                        type="button"
                        disabled={busyId === c.id}
                        onClick={() => void withdraw(c)}
                        className="rounded-[6px] border border-[#FF6B4A]/60 px-2.5 py-1 text-[11px] font-bold text-[#C73E20] transition-colors hover:bg-[#FF6B4A]/10 disabled:opacity-50"
                      >
                        Withdraw
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* DSR inbox */}
      <section className="surface-paper rounded-[12px] p-5">
        <h3 className="font-display text-[17px] font-bold text-[var(--fg-heading)]">Data-subject requests</h3>
        <p className="text-[12px] text-[var(--fg-muted)]">RA 10173 rights: access, rectification, erasure, portability, objection.</p>

        <div className="mt-4 grid gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-4 sm:grid-cols-[1fr_170px_1fr_auto]">
          <select
            value={dsrWorker}
            onChange={(e) => setDsrWorker(Number(e.target.value))}
            className="rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 py-2 text-[12.5px] text-[var(--fg)]"
            aria-label="Worker filing the request"
          >
            {data.workers.map((w) => (
              <option key={w.id} value={w.id}>{w.fullName} · {w.code}</option>
            ))}
          </select>
          <select
            value={dsrKind}
            onChange={(e) => setDsrKind(e.target.value as DataSubjectRequest["kind"])}
            className="rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 py-2 text-[12.5px] text-[var(--fg)]"
            aria-label="Request type"
          >
            <option value="access">Access copy</option>
            <option value="rectification">Rectification</option>
            <option value="erasure">Erasure</option>
            <option value="portability">Portability</option>
            <option value="objection">Objection</option>
          </select>
          <input
            value={dsrDetail}
            onChange={(e) => setDsrDetail(e.target.value)}
            placeholder="Detail of the request…"
            className="rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 py-2 text-[12.5px] text-[var(--fg)] outline-none focus:border-[#1F7A8C]"
          />
          <button
            type="button"
            onClick={() => void submitDsr()}
            disabled={!dsrDetail.trim()}
            className="rounded-[8px] bg-[#0B2A3A] px-4 py-2 text-[12.5px] font-bold text-[#F8F5EE] transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            File request
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {privacy.dsrRequests.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/50 px-4 py-3">
              <FileCheck2 className="size-4 shrink-0 text-[#1F7A8C]" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="maskable text-[13px] font-semibold text-[var(--fg-heading)]">
                  {d.workerName} · {d.kind}
                </p>
                <p className="maskable truncate text-[11.5px] text-[var(--fg-muted)]">{d.detail}</p>
              </div>
              <span className="font-mono text-[10px] text-[var(--fg-muted)]">due {d.dueDate}</span>
              <select
                value={d.status}
                disabled={busyId === d.id}
                onChange={(e) => void setDsr(d.id, e.target.value as DataSubjectRequest["status"])}
                className={cn("rounded-[6px] border px-2 py-1 font-mono text-[10.5px] font-semibold", DSR_TONE[d.status])}
                aria-label={`Status for request ${d.id}`}
              >
                <option value="received">received</option>
                <option value="in_review">in review</option>
                <option value="fulfilled">fulfilled</option>
                <option value="rejected">rejected</option>
              </select>
            </div>
          ))}
        </div>
      </section>

      {/* Audit log */}
      <section className="surface-paper rounded-[12px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-[17px] font-bold text-[var(--fg-heading)]">Append-only audit log</h3>
            <p className="text-[12px] text-[var(--fg-muted)]">
              Every view, edit, import, export, approval and consent change — {privacy.auditLog.length} entries.
            </p>
          </div>
          <button
            type="button"
            onClick={exportAuditCsv}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline-strong)] px-3 py-2 font-mono text-[11px] font-semibold text-[var(--fg)] hover:border-[#1F7A8C]"
          >
            <Download className="size-3.5" /> Export CSV
          </button>
        </div>
        <div className="mt-4 max-h-[380px] overflow-auto rounded-[10px] border border-[var(--hairline)]">
          <table className="w-full min-w-[720px] text-left text-[12px]">
            <thead className="sticky top-0 bg-[var(--surface)]">
              <tr className="border-b border-[var(--hairline)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                <th className="px-4 py-2.5">When</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Entity</th>
                <th className="px-4 py-2.5">Detail</th>
              </tr>
            </thead>
            <tbody>
              {privacy.auditLog.map((a) => (
                <tr key={a.id} className="border-b border-[var(--hairline)]/50">
                  <td className="maskable whitespace-nowrap px-4 py-2 font-mono text-[10.5px] text-[var(--fg-muted)]">
                    {new Date(a.createdAt).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </td>
                  <td className="maskable px-4 py-2 font-semibold text-[var(--fg-heading)]">{a.actor}</td>
                  <td className="px-4 py-2">
                    <StatusPill className={AUDIT_TONE[a.action]}>{a.action.replace("_", " ")}</StatusPill>
                  </td>
                  <td className="px-4 py-2 font-mono text-[10.5px] text-[var(--fg-muted)]">{a.entity}:{a.entityId}</td>
                  <td className="maskable px-4 py-2 text-[var(--fg)]">{a.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
        <ShieldCheck className="size-3.5 text-[#2A7A68]" />
        <BadgeCheck className="size-3.5 text-[#2A7A68]" />
        Demo safeguard — real deployments need a signed DPA, retention schedule and purge tooling.
      </p>
    </div>
  );
}
