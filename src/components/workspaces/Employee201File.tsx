import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  FileText,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { StatusPill } from "@/components/motion/Overlays";
import DigitalIDBadge from "@/components/workspaces/DigitalIDBadge";
import {
  STATUS_META,
  avatarStyle,
  formatDate,
  formatTime,
  initials,
  peso,
} from "@/lib/utils";
import type { OverviewPayload, Worker } from "@/lib/types";

export default function Employee201File({
  worker,
  overview,
}: {
  worker: Worker;
  overview: OverviewPayload;
}) {
  const zone = overview.zones.find((z) => z.slug === worker.zoneSlug);
  const history = overview.attendance.filter((a) => a.workerId === worker.id);
  const evals = overview.evaluations.filter((e) => e.workerId === worker.id);
  const certSoon = worker.certExpiry <= "2026-09-30";

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/app/employees"
        className="inline-flex w-fit items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#1F7A8C] hover:underline"
      >
        <ArrowLeft className="size-3.5" /> Back to 40-Employee Directory
      </Link>

      {/* 201 Header Plate */}
      <section className="surface-paper rounded-[14px] p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span
              className="grid size-20 shrink-0 place-items-center rounded-[10px] font-display text-[24px] font-bold shadow-tide"
              style={avatarStyle(worker.avatarHue)}
            >
              {initials(worker.fullName)}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="tide-tag text-[#0B2A3A]">201 FILE · {worker.code}</span>
                <span className="rounded-[2px] bg-[#7FC8B5]/25 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14473A]">
                  {worker.barangay}
                </span>
              </div>
              <h2 className="mt-2 font-display text-[clamp(1.7rem,3.2vw,2.4rem)] font-semibold text-[var(--fg-heading)]">
                {worker.fullName}
              </h2>
              <p className="text-[14px] text-[var(--fg-muted)]">
                {worker.role} · {worker.department} · {zone?.name ?? worker.zoneSlug}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)] px-4 py-3 text-center">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                Fairness
              </p>
              <p className="editorial-numeral mt-1 text-[28px] font-semibold text-[#1F7A8C]">
                {worker.fairnessScore}
              </p>
            </div>
            <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)] px-4 py-3 text-center">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                Punctuality
              </p>
              <p className="editorial-numeral mt-1 text-[28px] font-semibold text-[var(--fg-heading)]">
                {worker.punctualityScore}%
              </p>
            </div>
          </div>
        </div>

        <dl className="mt-6 grid gap-3 border-t border-[var(--hairline)] pt-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Age & Tenure", value: `${worker.age} yrs · ${worker.tenureMonths} months`, icon: ShieldCheck },
            { label: "Barangay Residency", value: worker.barangay, icon: MapPin },
            { label: "Mobile & Dialect", value: `${worker.phone} · ${worker.dialect}`, icon: Phone },
            { label: "Contracted Rate", value: `${peso(worker.hourlyRate, true)} / hr`, icon: FileText },
          ].map((item) => (
            <div key={item.label} className="rounded-[8px] border border-[var(--hairline)] bg-[var(--bg)]/55 p-3.5">
              <dt className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                <item.icon className="size-3.5 text-[#1F7A8C]" /> {item.label}
              </dt>
              <dd className="mt-1.5 text-[13.5px] font-semibold text-[var(--fg-heading)]">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Certifications & Emergency Contact */}
        <section className="surface-paper rounded-[14px] p-6 lg:col-span-5">
          <h3 className="font-display text-[17px] font-semibold text-[var(--fg-heading)]">
            Certifications, Contracts &amp; Emergency Contact
          </h3>

          {certSoon ? (
            <div className="mt-4 flex items-start gap-2.5 rounded-[8px] border border-[#C73E20]/40 bg-[#FF6B4A]/14 p-3.5 text-[12.5px] text-[#8A1F0B] dark:text-[#FFC1B3]">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>
                <strong>Certification expiry warning:</strong> Renew by{" "}
                <span className="font-mono font-bold">{worker.certExpiry}</span>. Paid refresher shift eligible.
              </span>
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2">
            {worker.certifications.length > 0 ? (
              worker.certifications.map((cert) => (
                <span
                  key={cert}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#1F7A8C]/35 bg-[#1F7A8C]/10 px-2.5 py-1 font-mono text-[11px] text-[var(--fg-heading)]"
                >
                  <BadgeCheck className="size-3.5 text-[#1F7A8C]" />
                  {cert}
                </span>
              ))
            ) : (
              <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                No TESDA/rescue certs yet — eligible for AVEN local training grant.
              </span>
            )}
          </div>

          <div className="mt-5 space-y-2.5 border-t border-[var(--hairline)] pt-4 text-[13px]">
            <p>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                Emergency Contact:
              </span>{" "}
              <strong>{worker.emergencyContact || "On file at Brgy. Look office"}</strong>
            </p>
            <p>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                Employment Contract:
              </span>{" "}
              Regular Full-Time · Signed {formatDate(worker.joinedAt)}
            </p>
            <p>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                Workload Ledger:
              </span>{" "}
              {worker.weekendShifts} weekend · {worker.holidayShifts} holiday · {worker.nightShifts} night shifts
            </p>
          </div>
        </section>

        {/* Attendance Log & Evaluations */}
        <section className="surface-paper rounded-[14px] p-6 lg:col-span-7">
          <h3 className="font-display text-[17px] font-semibold text-[var(--fg-heading)]">
            Verified Attendance &amp; Evaluations
          </h3>

          <ul className="mt-4 space-y-2">
            {history.map((row) => {
              const meta = STATUS_META[row.status];
              return (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg)]/55 px-3.5 py-2.5"
                >
                  <div>
                    <p className="font-mono text-[12px] font-semibold text-[var(--fg-heading)]">
                      {formatDate(row.clockInAt)} · {formatTime(row.clockInAt)} → {formatTime(row.clockOutAt)}
                    </p>
                    <p className="font-mono text-[10.5px] text-[var(--fg-muted)]">
                      {row.hours.toFixed(2)}h · {row.breakMinutes}m break · {row.zoneName}
                    </p>
                  </div>
                  <StatusPill className={meta.tone} dot={meta.dot}>
                    {meta.label}
                  </StatusPill>
                </li>
              );
            })}
          </ul>

          {evals.length > 0 ? (
            <div className="mt-6 border-t border-[var(--hairline)] pt-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                Supervisor Evaluations
              </p>
              <ul className="mt-2.5 space-y-2.5">
                {evals.map((ev) => (
                  <li key={ev.id} className="rounded-[8px] border border-[var(--hairline)] p-3.5">
                    <div className="flex justify-between font-mono text-[11px]">
                      <strong>{ev.period} · {ev.reviewer}</strong>
                      <span className="text-[#C73E20] font-bold">★ {ev.rating.toFixed(1)} / 5.0</span>
                    </div>
                    <p className="mt-1.5 text-[13px] text-[var(--fg)]">{ev.summary}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        {/* Digital ID badge (ported from CREMS DigitalIDCard) */}
        <section className="surface-paper flex items-start justify-center rounded-[14px] p-6 lg:col-span-12">
          <DigitalIDBadge worker={worker} zone={zone} />
        </section>
      </div>
    </div>
  );
}
