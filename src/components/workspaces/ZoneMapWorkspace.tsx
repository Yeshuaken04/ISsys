"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Radio, Users } from "lucide-react";
import { StatusPill } from "@/components/motion/Overlays";
import { useLiveOverview } from "@/lib/use-live";
import {
  STATUS_META,
  ZONE_CODE,
  avatarStyle,
  formatTime,
  initials,
} from "@/lib/utils";
import type { AttendanceStatus, OverviewPayload } from "@/lib/types";

const ResortZone3DMap = dynamic(
  () => import("@/components/three/ResortZone3DMap"),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-[540px] place-items-center rounded-[14px] border border-[var(--hairline)] bg-[#0B2A3A] text-[#F8F5EE]">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em]">
          Loading 3D Baybayin Cove Buoy Map…
        </p>
      </div>
    ),
  },
);

export default function ZoneMapWorkspace({ initial }: { initial: OverviewPayload }) {
  const { data } = useLiveOverview(initial);
  const [slug, setSlug] = useState(initial.zones[0]?.slug ?? "beach");
  const [liveOverrides, setLiveOverrides] = useState<Record<number, AttendanceStatus>>({});
  const [lastPing, setLastPing] = useState("Live buoy telemetry connected");

  // Simulated real-time status pings (on duty / break / late) via setInterval
  useEffect(() => {
    const statuses: AttendanceStatus[] = ["present", "break", "present", "late"];
    let step = 0;
    const id = window.setInterval(() => {
      if (data.attendance.length === 0) return;
      const idx = (step * 7) % data.attendance.length;
      const row = data.attendance[idx];
      if (!row || row.status === "on_leave" || row.status === "absent") return;
      const next = statuses[step % statuses.length];
      step += 1;
      setLiveOverrides((prev) => ({ ...prev, [row.id]: next }));
      setLastPing(
        `Ping · ${row.workerName.split(" ")[0]} (${row.zoneName}) → ${STATUS_META[next].label}`,
      );
    }, 6500);
    return () => window.clearInterval(id);
  }, [data.attendance]);

  const zone = data.zones.find((z) => z.slug === slug) ?? data.zones[0];
  const roster = useMemo(
    () =>
      data.attendance
        .filter((row) => row.zoneSlug === slug)
        .map((row) => ({
          ...row,
          status: liveOverrides[row.id] ?? row.status,
        })),
    [data.attendance, slug, liveOverrides],
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1F7A8C]">
            Real-Time Monitoring · 6 Cove Zones
          </p>
          <h2 className="mt-1 font-display text-[clamp(1.6rem,3vw,2.1rem)] font-semibold text-[var(--fg-heading)]">
            On Duty Now · Baybayin Cove Buoy Map
          </h2>
        </div>
        <span className="inline-flex items-center gap-2 rounded-[2px] border border-[#2A7A68]/35 bg-[#7FC8B5]/20 px-3 py-1.5 font-mono text-[10.5px] text-[#14473A] dark:text-[#B2E2D5]">
          <Radio className="size-3.5 animate-pulse" />
          {lastPing}
        </span>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <ResortZone3DMap
          zones={data.zones}
          selectedSlug={slug}
          onSelectZone={setSlug}
          className="h-[540px] xl:col-span-7"
        />

        <div className="flex flex-col gap-4 xl:col-span-5">
          <section className="surface-paper rounded-[14px] p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1F7A8C]">
                  {ZONE_CODE[zone.kind]} · {zone.radiusM}m Geofence
                </p>
                <h3 className="mt-1 font-display text-[21px] font-semibold text-[var(--fg-heading)]">
                  {zone.name}
                </h3>
              </div>
              <span className="tide-tag text-[#0B2A3A]">
                {zone.onDuty}/{zone.capacity} Duty
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5 font-mono text-[11px]">
              <div className="rounded-[8px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-3">
                <p className="text-[9.5px] uppercase text-[var(--fg-muted)]">On Duty</p>
                <p className="mt-1 text-[17px] font-bold text-[#14473A] dark:text-[#7FC8B5]">
                  {zone.onDuty}
                </p>
              </div>
              <div className="rounded-[8px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-3">
                <p className="text-[9.5px] uppercase text-[var(--fg-muted)]">On Break</p>
                <p className="mt-1 text-[17px] font-bold text-[var(--fg-heading)]">
                  {zone.onBreak ?? 0}
                </p>
              </div>
              <div className="rounded-[8px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-3">
                <p className="text-[9.5px] uppercase text-[var(--fg-muted)]">Late</p>
                <p className="mt-1 text-[17px] font-bold text-[#C73E20]">
                  {zone.lateCount ?? 0}
                </p>
              </div>
            </div>
          </section>

          <section className="surface-paper flex flex-1 flex-col rounded-[14px] p-5">
            <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-3">
              <h4 className="font-display text-[16px] font-semibold text-[var(--fg-heading)]">
                Crew at {zone.name} ({roster.length})
              </h4>
              <Users className="size-4 text-[#1F7A8C]" />
            </div>
            <ul className="mt-3 max-h-[330px] divide-y divide-[var(--hairline)] overflow-y-auto pr-1">
              {roster.map((row) => {
                const meta = STATUS_META[row.status];
                return (
                  <li key={row.id} className="flex items-center gap-3 py-2.5">
                    <span
                      className="grid size-8 shrink-0 place-items-center rounded-[4px] font-display text-[11px] font-bold"
                      style={avatarStyle(row.avatarHue)}
                    >
                      {initials(row.workerName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/app/employees/${row.workerId}`}
                        className="block truncate text-[13px] font-semibold text-[var(--fg-heading)] hover:text-[#1F7A8C]"
                      >
                        {row.workerName}
                      </Link>
                      <p className="truncate font-mono text-[10px] text-[var(--fg-muted)]">
                        {row.role} · in {formatTime(row.clockInAt)}
                      </p>
                    </div>
                    <StatusPill className={meta.tone} dot={meta.dot}>
                      {meta.label}
                    </StatusPill>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
