"use client";

import { useState } from "react";
import { ArrowRight, CalendarDays, MapPin, Users } from "lucide-react";
import { useLiveOverview } from "@/lib/use-live";
import { useToast } from "@/components/motion/Toast";
import type { Applicant, OverviewPayload } from "@/lib/types";

const SEASONS = [
  {
    name: "Summer Peak (Apr–May)",
    occupancy: 94,
    currentStaff: 40,
    recommended: 48,
    gap: "+8 seasonal local hires (Kitchen & Housekeeping)",
  },
  {
    name: "Semana Santa Week",
    occupancy: 98,
    currentStaff: 40,
    recommended: 52,
    gap: "+12 relief crew · 100% Brgy. Look priority list",
  },
  {
    name: "Long Weekends (Aug–Nov)",
    occupancy: 82,
    currentStaff: 40,
    recommended: 42,
    gap: "+2 Boatmen & Beach Lifeguards",
  },
  {
    name: "Christmas & New Year",
    occupancy: 96,
    currentStaff: 40,
    recommended: 50,
    gap: "+10 banquet & Hapunan Rush team · double-pay budgeted",
  },
];

const STAGES: { key: Applicant["stage"]; label: string }[] = [
  { key: "applicant", label: "Applicant" },
  { key: "interview", label: "Interview" },
  { key: "trial", label: "Paid Trial Shift" },
  { key: "hired", label: "Hired" },
];

export function PlanningWorkspace({ initial }: { initial: OverviewPayload }) {
  const { data } = useLiveOverview(initial);

  const byBarangay = new Map<string, number>();
  for (const w of data.workers) {
    byBarangay.set(w.barangay, (byBarangay.get(w.barangay) ?? 0) + 1);
  }
  const barangays = [...byBarangay.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1F7A8C]">
          Evidence-Based Staffing · AVEN
        </p>
        <h2 className="mt-1 font-display text-[clamp(1.6rem,3vw,2.1rem)] font-semibold text-[var(--fg-heading)]">
          Peak-Season Forecast &amp; Barangay Hiring Impact
        </h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="surface-paper rounded-[12px] p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--fg-muted)]">
            Local Barangay Hiring
          </p>
          <p className="editorial-numeral mt-2 text-[36px] font-semibold text-[#1F7A8C]">
            {data.stats.localHirePct}%
          </p>
          <p className="mt-1 text-[12px] text-[var(--fg-muted)]">
            37 of 40 crew live within 15 min of AVEN
          </p>
        </div>
        <div className="surface-paper rounded-[12px] p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--fg-muted)]">
            Average Tenure
          </p>
          <p className="editorial-numeral mt-2 text-[36px] font-semibold text-[var(--fg-heading)]">
            31.4 mo
          </p>
          <p className="mt-1 text-[12px] text-[var(--fg-muted)]">
            Up from 11.2 mo prior to IS SYSTEM fair scheduling
          </p>
        </div>
        <div className="surface-paper rounded-[12px] p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--fg-muted)]">
            Next Peak Surge
          </p>
          <p className="editorial-numeral mt-2 text-[36px] font-semibold text-[#C73E20]">
            +12 crew
          </p>
          <p className="mt-1 text-[12px] text-[var(--fg-muted)]">
            Recommended for Semana Santa 98% occupancy
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <section className="surface-paper rounded-[14px] p-5 sm:p-6 xl:col-span-8">
          <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-4">
            <h3 className="font-display text-[17px] font-semibold text-[var(--fg-heading)]">
              Occupancy vs. Recommended Staffing
            </h3>
            <CalendarDays className="size-4 text-[#1F7A8C]" />
          </div>

          <ul className="mt-5 space-y-5">
            {SEASONS.map((s) => (
              <li key={s.name} className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/55 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-display text-[16px] font-semibold text-[var(--fg-heading)]">
                    {s.name}
                  </p>
                  <span className="font-mono text-[11px] font-bold text-[#C73E20]">
                    {s.occupancy}% booked occupancy
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 font-mono text-[11px]">
                  <div>
                    <span className="text-[var(--fg-muted)]">Current core: </span>
                    <strong>{s.currentStaff} staff</strong>
                    <div className="mt-1 h-2 rounded-[2px] bg-[var(--surface-muted)]">
                      <div
                        className="h-full bg-[#1F7A8C]"
                        style={{ width: `${(s.currentStaff / 56) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <span className="text-[var(--fg-muted)]">Recommended: </span>
                    <strong>{s.recommended} staff</strong>
                    <div className="mt-1 h-2 rounded-[2px] bg-[var(--surface-muted)]">
                      <div
                        className="h-full bg-[#FF6B4A]"
                        style={{ width: `${(s.recommended / 56) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 text-[12.5px] text-[var(--fg-muted)]">{s.gap}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="surface-paper rounded-[14px] p-5 sm:p-6 xl:col-span-4">
          <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-4">
            <h3 className="font-display text-[17px] font-semibold text-[var(--fg-heading)]">
              Barangay Residency
            </h3>
            <Users className="size-4 text-[#1F7A8C]" />
          </div>
          <ul className="mt-5 space-y-4">
            {barangays.map(([b, count]) => (
              <li key={b}>
                <div className="flex items-center justify-between font-mono text-[12px]">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-[#1F7A8C]" /> {b}
                  </span>
                  <strong>{count} staff</strong>
                </div>
                <div className="mt-1.5 h-2 rounded-[2px] bg-[var(--surface-muted)]">
                  <div
                    className="h-full bg-[#0B2A3A] dark:bg-[#7FC8B5]"
                    style={{ width: `${(count / data.workers.length) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export function RecruitmentWorkspace({ initial }: { initial: OverviewPayload }) {
  const toast = useToast();
  const [list, setList] = useState<Applicant[]>(initial.applicants);

  const advance = async (app: Applicant) => {
    const order: Applicant["stage"][] = ["applicant", "interview", "trial", "hired"];
    const nextIdx = Math.min(order.length - 1, order.indexOf(app.stage) + 1);
    const nextStage = order[nextIdx];
    setList((prev) => prev.map((a) => (a.id === app.id ? { ...a, stage: nextStage } : a)));
    try {
      await fetch("/api/applicants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: app.id, stage: nextStage }),
      });
      toast.push({
        title: `${app.fullName} moved to ${nextStage}`,
        description: `${app.role} · ${app.barangay}`,
        tone: "success",
      });
    } catch {
      toast.push({ title: "Updated locally", tone: "info" });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1F7A8C]">
          Local Hiring Pipeline · Brgy. Look Priority
        </p>
        <h2 className="mt-1 font-display text-[clamp(1.6rem,3vw,2.1rem)] font-semibold text-[var(--fg-heading)]">
          Recruitment Board ({list.length} candidates)
        </h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STAGES.map((stage) => {
          const cards = list.filter((a) => a.stage === stage.key);
          return (
            <section key={stage.key} className="surface-paper flex min-h-[380px] flex-col rounded-[14px] p-4">
              <div className="flex items-baseline justify-between border-b border-[var(--hairline)] pb-3">
                <h3 className="font-display text-[15.5px] font-semibold text-[var(--fg-heading)]">
                  {stage.label}
                </h3>
                <span className="font-mono text-[11px] font-bold text-[#1F7A8C]">
                  {cards.length}
                </span>
              </div>

              <ul className="mt-4 flex flex-1 flex-col gap-3">
                {cards.map((app) => (
                  <li
                    key={app.id}
                    className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-3.5"
                  >
                    <p className="font-display text-[15px] font-semibold text-[var(--fg-heading)]">
                      {app.fullName}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#1F7A8C]">
                      {app.role} · {app.department}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[var(--fg-muted)]">
                      {app.barangay} · Applied {app.appliedAt}
                    </p>
                    <p className="mt-2 text-[12px] leading-relaxed text-[var(--fg)]">
                      {app.note}
                    </p>
                    {stage.key !== "hired" ? (
                      <button
                        type="button"
                        onClick={() => void advance(app)}
                        className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-[4px] bg-[#0B2A3A] py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#F8F5EE] hover:bg-[#1F7A8C]"
                      >
                        Advance stage <ArrowRight className="size-3" />
                      </button>
                    ) : (
                      <p className="mt-3 text-center font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#2A7A68]">
                        ● Ready for 201 File
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
