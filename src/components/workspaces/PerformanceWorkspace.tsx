"use client";

import { useState } from "react";
import { Award, Plus, Star } from "lucide-react";
import { useLiveOverview } from "@/lib/use-live";
import { useToast } from "@/components/motion/Toast";
import type { OverviewPayload } from "@/lib/types";

export default function PerformanceWorkspace({ initial }: { initial: OverviewPayload }) {
  const { data, refresh } = useLiveOverview(initial);
  const toast = useToast();

  const [workerId, setWorkerId] = useState(initial.workers[0]?.id ?? 1);
  const [rating, setRating] = useState("4.7");
  const [punctuality, setPunctuality] = useState("94");
  const [teamwork, setTeamwork] = useState("95");
  const [guestCare, setGuestCare] = useState("96");
  const [summary, setSummary] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (summary.trim().length < 8) {
      toast.push({ title: "Add a short evaluation note first.", tone: "warning" });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/evaluations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workerId: Number(workerId),
          reviewer: "Ate Liza Mendoza",
          period: "Q3 2026",
          rating: Number(rating),
          punctuality: Number(punctuality),
          teamwork: Number(teamwork),
          guestCare: Number(guestCare),
          summary,
        }),
      });
      const json = (await res.json()) as { ok: boolean; message: string };
      toast.push({
        title: json.ok ? "Evaluation logged to 201 file" : "Could not save",
        description: json.message,
        tone: json.ok ? "success" : "warning",
      });
      if (json.ok) {
        setSummary("");
        await refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1F7A8C]">
          Performance &amp; Punctuality Evidence
        </p>
        <h2 className="mt-1 font-display text-[clamp(1.6rem,3vw,2.1rem)] font-semibold text-[var(--fg-heading)]">
          Employee Evaluations &amp; Form Builder
        </h2>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Evaluation History */}
        <section className="surface-paper rounded-[14px] p-5 sm:p-6 xl:col-span-7">
          <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-4">
            <h3 className="font-display text-[17px] font-semibold text-[var(--fg-heading)]">
              Recorded Evaluations ({data.evaluations.length})
            </h3>
            <Award className="size-4 text-[#1F7A8C]" strokeWidth={1.7} />
          </div>

          <ul className="mt-4 space-y-4">
            {data.evaluations.map((ev) => (
              <li
                key={ev.id}
                className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/55 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-[16px] font-semibold text-[var(--fg-heading)]">
                      {ev.workerName}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                      {ev.workerCode} · {ev.department} · {ev.period} · Reviewed by {ev.reviewer}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-[2px] bg-[#0B2A3A] px-2.5 py-1 font-mono text-[12px] font-bold text-[#F8F5EE]">
                    <Star className="size-3.5 fill-[#FF6B4A] text-[#FF6B4A]" />
                    {ev.rating.toFixed(1)}
                  </span>
                </div>
                <p className="mt-3 text-[13.5px] leading-relaxed text-[var(--fg)]">
                  {ev.summary}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[var(--hairline)] pt-3 font-mono text-[10.5px]">
                  <span>Punctuality: <strong>{ev.punctuality}%</strong></span>
                  <span>Teamwork: <strong>{ev.teamwork}%</strong></span>
                  <span>Guest Care: <strong>{ev.guestCare}%</strong></span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Evaluation Form Builder */}
        <section className="surface-paper rounded-[14px] p-5 sm:p-6 xl:col-span-5">
          <h3 className="font-display text-[17px] font-semibold text-[var(--fg-heading)]">
            Record New Evaluation
          </h3>
          <p className="mt-1 text-[12.5px] text-[var(--fg-muted)]">
            Scores tie directly to verified IS SYSTEM punctuality records — never guesswork.
          </p>

          <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
            <div>
              <label htmlFor="ev-worker" className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                Employee
              </label>
              <select
                id="ev-worker"
                value={workerId}
                onChange={(e) => setWorkerId(Number(e.target.value))}
                className="mt-1.5 h-10 w-full rounded-[6px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[13px] text-[var(--fg)]"
              >
                {data.workers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.fullName} ({w.code} · {w.department})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ev-rating" className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                  Rating (1.0–5.0)
                </label>
                <input
                  id="ev-rating"
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="tide-input mt-1 h-10 w-full font-mono text-[14px]"
                />
              </div>
              <div>
                <label htmlFor="ev-punc" className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                  Punctuality (%)
                </label>
                <input
                  id="ev-punc"
                  type="number"
                  min="50"
                  max="100"
                  value={punctuality}
                  onChange={(e) => setPunctuality(e.target.value)}
                  className="tide-input mt-1 h-10 w-full font-mono text-[14px]"
                />
              </div>
              <div>
                <label htmlFor="ev-team" className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                  Teamwork (%)
                </label>
                <input
                  id="ev-team"
                  type="number"
                  min="50"
                  max="100"
                  value={teamwork}
                  onChange={(e) => setTeamwork(e.target.value)}
                  className="tide-input mt-1 h-10 w-full font-mono text-[14px]"
                />
              </div>
              <div>
                <label htmlFor="ev-guest" className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                  Guest Care (%)
                </label>
                <input
                  id="ev-guest"
                  type="number"
                  min="50"
                  max="100"
                  value={guestCare}
                  onChange={(e) => setGuestCare(e.target.value)}
                  className="tide-input mt-1 h-10 w-full font-mono text-[14px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ev-note" className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                Supervisor Observation
              </label>
              <textarea
                id="ev-note"
                rows={4}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Note shift dependability, guest warmth, and TESDA upskilling goals…"
                className="tide-input mt-1 w-full py-2 text-[13.5px]"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#0B2A3A] px-5 text-[13px] font-semibold text-[#F8F5EE] disabled:opacity-50"
            >
              <Plus className="size-4" />
              {saving ? "Saving…" : "Save Evaluation to 201 File"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
