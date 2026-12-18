"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, MapPin, Search } from "lucide-react";
import { DEPARTMENTS } from "@/lib/seed-data";
import { useLiveOverview } from "@/lib/use-live";
import { avatarStyle, cn, initials, peso } from "@/lib/utils";
import type { OverviewPayload } from "@/lib/types";

export default function StaffDirectory({ initial }: { initial: OverviewPayload }) {
  const { data } = useLiveOverview(initial);
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("all");

  const workers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.workers.filter((w) => {
      if (dept !== "all" && w.department !== dept) return false;
      if (!q) return true;
      return (
        w.fullName.toLowerCase().includes(q) ||
        w.code.toLowerCase().includes(q) ||
        w.role.toLowerCase().includes(q) ||
        w.barangay.toLowerCase().includes(q) ||
        w.certifications.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [data.workers, query, dept]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1F7A8C]">
            Employee 201 Files · 8 Departments · {data.stats.localHirePct}% Barangay Local
          </p>
          <h2 className="mt-1 font-display text-[clamp(1.6rem,3vw,2.1rem)] font-semibold text-[var(--fg-heading)]">
            {workers.length} of {data.workers.length} AVEN Employees
          </h2>
        </div>

        <div className="relative w-full sm:w-[270px]">
          <Search className="pointer-events-none absolute left-0 top-1/2 size-4 -translate-y-1/2 text-[var(--fg-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, code, barangay, cert…"
            className="tide-input h-10 w-full pl-6 text-[13px] text-[var(--fg)]"
          />
        </div>
      </div>

      {/* 8-Department filter */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setDept("all")}
          className={cn(
            "rounded-[2px] border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em]",
            dept === "all"
              ? "border-[#0B2A3A] bg-[#0B2A3A] text-[#F8F5EE]"
              : "border-[var(--hairline-strong)] text-[var(--fg-muted)]",
          )}
        >
          All ({data.workers.length})
        </button>
        {DEPARTMENTS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDept(d)}
            className={cn(
              "rounded-[2px] border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em]",
              dept === d
                ? "border-[#0B2A3A] bg-[#0B2A3A] text-[#F8F5EE]"
                : "border-[var(--hairline-strong)] text-[var(--fg-muted)]",
            )}
          >
            {d}
          </button>
        ))}
      </div>

      <ul className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {workers.map((w) => {
          const expiring = w.certExpiry <= "2026-09-30" && w.certifications.length > 0;
          return (
            <li key={w.id}>
              <Link
                href={`/app/employees/${w.id}`}
                className="surface-paper group flex h-full flex-col justify-between rounded-[12px] p-4 transition-all duration-120 hover:-translate-y-0.5 hover:border-[#1F7A8C]"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <span
                      className="grid size-11 shrink-0 place-items-center rounded-[4px] font-display text-[13px] font-bold"
                      style={avatarStyle(w.avatarHue)}
                    >
                      {initials(w.fullName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="maskable truncate font-display text-[15.5px] font-semibold text-[var(--fg-heading)] group-hover:text-[#1F7A8C]">
                        {w.fullName}
                      </p>
                      <p className="truncate text-[12px] text-[var(--fg-muted)]">
                        {w.role} · {w.department}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 font-mono text-[10px] text-[#1F7A8C]">
                        <MapPin className="size-3" /> {w.barangay} · {w.code}
                      </p>
                    </div>
                    <ArrowUpRight className="size-4 shrink-0 text-[var(--fg-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#C73E20]" />
                  </div>

                  {expiring ? (
                    <p className="mt-3 inline-flex items-center gap-1.5 rounded-[2px] border border-[#C73E20]/35 bg-[#FF6B4A]/12 px-2 py-1 font-mono text-[10px] text-[#9E2E16] dark:text-[#FFC1B3]">
                      <AlertTriangle className="size-3" />
                      Cert exp. {w.certExpiry}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--hairline)] pt-3 font-mono text-[11px] text-[var(--fg-muted)]">
                  <span>Fairness: <strong className="text-[var(--fg-heading)]">{w.fairnessScore}</strong></span>
                  <span>Punc: <strong className="text-[var(--fg-heading)]">{w.punctualityScore}%</strong></span>
                  <span>{peso(w.hourlyRate, true)}/h</span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
