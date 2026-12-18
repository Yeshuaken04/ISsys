import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { RESORT, zoneBySlug } from "./seed-data";
import type {
  AttendanceStatus,
  FairnessSnapshot,
  FairnessSwapSuggestion,
  ShiftCard,
  Worker,
  Zone,
} from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const clamp = (v: number, min = 0, max = 100) =>
  Math.min(max, Math.max(min, v));

export const round = (v: number, digits = 1) => {
  const p = 10 ** digits;
  return Math.round(v * p) / p;
};

export const peso = (v: number, showCentavos = false) =>
  `₱${v.toLocaleString("en-PH", {
    minimumFractionDigits: showCentavos ? 2 : 0,
    maximumFractionDigits: showCentavos ? 2 : 0,
  })}`;

export function formatTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-PH", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Math.max(0, Date.now() - then);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function hoursBetween(start: string, end: string): number {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  let diff = eh * 60 + em - (sh * 60 + sm);
  if (diff <= 0) diff += 24 * 60;
  return round(diff / 60, 2);
}

/** Great-circle distance in metres. */
export function haversineM(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

export function zoneCenter(slug: string): { lat: number; lng: number } {
  const zone = zoneBySlug(slug);
  return {
    lat: RESORT.baseLat + zone.latOffset,
    lng: RESORT.baseLng + zone.lngOffset,
  };
}

export function checkGeofence(
  slug: string,
  lat: number,
  lng: number,
): { distanceM: number; within: boolean; radiusM: number } {
  const zone = zoneBySlug(slug);
  const c = zoneCenter(slug);
  const distanceM = haversineM(c.lat, c.lng, lat, lng);
  return { distanceM, within: distanceM <= zone.radiusM, radiusM: zone.radiusM };
}

/** WCAG AA status badges — always paired with dot/shape + label, never color alone. */
export const STATUS_META: Record<
  AttendanceStatus,
  { label: string; tone: string; dot: string; shape: string }
> = {
  present: {
    label: "On Duty",
    tone: "bg-[#7FC8B5]/20 text-[#14473A] dark:text-[#B2E2D5] border-[#2A7A68]/35",
    dot: "bg-[#2A7A68]",
    shape: "●",
  },
  late: {
    label: "Late",
    tone: "bg-[#FF6B4A]/15 text-[#9E2E16] dark:text-[#FFC1B3] border-[#C73E20]/40",
    dot: "bg-[#E04E2E]",
    shape: "▲",
  },
  overtime: {
    label: "Overtime",
    tone: "bg-[#1F7A8C]/16 text-[#0B2A3A] dark:text-[#9BC4D3] border-[#1F7A8C]/40",
    dot: "bg-[#1F7A8C]",
    shape: "◆",
  },
  absent: {
    label: "Absent",
    tone: "bg-[#C73E20]/15 text-[#8A1F0B] dark:text-[#FF967D] border-[#C73E20]/50",
    dot: "bg-[#C73E20]",
    shape: "■",
  },
  break: {
    label: "On Break",
    tone: "bg-[#C9AF82]/25 text-[#5A4426] dark:text-[#EFE3CC] border-[#A98B5B]/45",
    dot: "bg-[#A98B5B]",
    shape: "◐",
  },
  on_leave: {
    label: "On Leave",
    tone: "bg-[#0B2A3A]/8 text-[#39505C] dark:text-[#B8CED6] border-[#0B2A3A]/20",
    dot: "bg-[#63808E]",
    shape: "○",
  },
};

export const SHIFT_STATUS_META: Record<
  string,
  { label: string; tone: string }
> = {
  approved: {
    label: "Approved",
    tone: "bg-[#7FC8B5]/20 text-[#14473A] border-[#2A7A68]/35",
  },
  scheduled: {
    label: "Scheduled",
    tone: "bg-[#1F7A8C]/14 text-[#0B2A3A] border-[#1F7A8C]/35",
  },
  swap_requested: {
    label: "Swap requested",
    tone: "bg-[#C9AF82]/25 text-[#5A4426] border-[#A98B5B]/45",
  },
  conflict: {
    label: "Conflict",
    tone: "bg-[#FF6B4A]/18 text-[#9E2E16] border-[#C73E20]/45",
  },
};

/** Restyled crisp monoline codes (NO emoji used as UI illustrations). */
export const ZONE_CODE: Record<string, string> = {
  beach: "Z1",
  pool: "Z2",
  kitchen: "Z3",
  rooms: "Z4",
  boats: "Z5",
  gate: "Z6",
};

export const ZONE_KIND_ICON = ZONE_CODE;

/**
 * Workload Fairness Engine (50% hours vs target, 20% weekend, 20% holiday, 10% night).
 * Team Fairness Index = 100 - normalized standard deviation.
 * Also produces concrete swap suggestions.
 */
export function computeFairness(
  shifts: ShiftCard[],
  zones: Zone[],
  workersList: Worker[] = [],
  includeSuggestions = true,
): FairnessSnapshot {
  const byWorker = new Map<number, number>();
  for (const s of shifts) {
    byWorker.set(
      s.workerId,
      (byWorker.get(s.workerId) ?? 0) + hoursBetween(s.startTime, s.endTime),
    );
  }

  // Weighted composite workload score per worker
  const workerMap = new Map(workersList.map((w) => [w.id, w]));
  const loads: number[] = [];
  for (const [workerId, h] of byWorker.entries()) {
    const w = workerMap.get(workerId);
    const hourRatio = h / 8; // target 8h/day
    const wknd = (w?.weekendShifts ?? 2) / 2;
    const hol = (w?.holidayShifts ?? 1) / 1;
    const night = (w?.nightShifts ?? 0) / 2;
    const composite = hourRatio * 0.5 + wknd * 0.2 + hol * 0.2 + night * 0.1;
    loads.push(composite);
  }

  const hours = [...byWorker.values()];
  const meanH = hours.length
    ? hours.reduce((a, b) => a + b, 0) / hours.length
    : 8;
  const varianceH = hours.length
    ? hours.reduce((a, b) => a + (b - meanH) ** 2, 0) / hours.length
    : 0;
  const spread = round(Math.sqrt(varianceH), 2);

  const meanL = loads.length
    ? loads.reduce((a, b) => a + b, 0) / loads.length
    : 1;
  const stdL = loads.length
    ? Math.sqrt(
        loads.reduce((a, b) => a + (b - meanL) ** 2, 0) / loads.length,
      )
    : 0;
  const normalizedStd = meanL > 0 ? stdL / meanL : 0;

  const overtimeWorkers = [...byWorker.values()].filter((h) => h > 9).length;
  const index = round(clamp(100 - normalizedStd * 62 - overtimeWorkers * 1.8, 0, 100), 1);

  const topZones = zones
    .map((z) => {
      const zoneShifts = shifts.filter((s) => s.zoneSlug === z.slug);
      const zw = new Map<number, number>();
      for (const s of zoneShifts) {
        zw.set(s.workerId, (zw.get(s.workerId) ?? 0) + hoursBetween(s.startTime, s.endTime));
      }
      const zh = [...zw.values()];
      const zm = zh.length ? zh.reduce((a, b) => a + b, 0) / zh.length : 8;
      const zv = zh.length
        ? zh.reduce((a, b) => a + (b - zm) ** 2, 0) / zh.length
        : 0;
      const zcv = zm > 0 ? Math.sqrt(zv) / zm : 0;
      return {
        zone: z.name,
        index: round(clamp(100 - zcv * 68, 0, 100), 1),
      };
    })
    .sort((a, b) => b.index - a.index);

  const SHORT: Record<string, string> = {
    beach: "Beach",
    pool: "Lagoon Pool",
    kitchen: "Kusina",
    rooms: "Cove Villas",
    boats: "Boats",
    gate: "Arrival Gate",
  };

  const distribution = zones.map((z) => {
    const zoneShifts = shifts.filter((s) => s.zoneSlug === z.slug);
    const total = zoneShifts.reduce(
      (acc, s) => acc + hoursBetween(s.startTime, s.endTime),
      0,
    );
    const count = new Set(zoneShifts.map((s) => s.workerId)).size || 1;
    return {
      label: SHORT[z.kind] ?? z.name,
      hours: round(total / count, 1),
      target: 8,
    };
  });

  // Concrete swap suggestions — real simulated deltas, not estimates.
  // Each candidate is applied to a trial roster and the Fairness Index is
  // recomputed (with suggestions disabled to avoid infinite recursion), so the
  // label's hours/fairness numbers are genuine.
  const suggestions: FairnessSwapSuggestion[] = [];
  if (!includeSuggestions) {
    return { index, spread, overtimeWorkers, topZones, distribution, suggestions };
  }
  const overloaded = [...byWorker.entries()]
    .filter(([, h]) => h > 10)
    .sort((a, b) => b[1] - a[1]);

  for (const [overId] of overloaded.slice(0, 3)) {
    const overShift = shifts.find(
      (s) => s.workerId === overId && (s.status === "conflict" || s.title.startsWith("Sat")),
    );
    if (!overShift) continue;
    const shiftLen = hoursBetween(overShift.startTime, overShift.endTime);
    const fromFirst = overShift.workerName.split(" ")[0];

    let best: FairnessSwapSuggestion | null = null;
    // Same-zone floaters first, then the wider active roster — relief blocks
    // can be covered across zones.
    const peers = workersList
      .filter((w) => w.id !== overId && w.status === "active")
      .sort(
        (a, b) =>
          Number(b.zoneSlug === overShift.zoneSlug) -
          Number(a.zoneSlug === overShift.zoneSlug),
      );

    for (const peer of peers.slice(0, 8)) {
      const peerShifts = shifts.filter((s) => s.workerId === peer.id);
      const peerHours = byWorker.get(peer.id) ?? 0;
      const toFirst = peer.fullName.split(" ")[0];

      // Option A — outright move, only when the peer has real slack.
      if (peerHours + shiftLen <= 10) {
        const trial = shifts.map((s) =>
          s.id === overShift.id ? { ...s, workerId: peer.id } : s,
        );
        const gain = round(computeFairness(trial, zones, workersList, false).index - index, 1);
        if (gain > 0.05 && (!best || gain > best.fairnessGain)) {
          best = {
            fromWorkerId: overId,
            fromWorker: overShift.workerName,
            toWorkerId: peer.id,
            toWorker: peer.fullName,
            shiftTitle: overShift.title,
            hoursDelta: round(-shiftLen, 1),
            fairnessGain: gain,
            label: `Move ${overShift.title} from ${fromFirst} to ${toFirst}: −${round(shiftLen, 1)}h, +${gain} pts fairness`,
          };
        }
      }

      // Option B — swap with one of the peer's blocks (keeps everyone's hours
      // level while evening out weekend/night/holiday load).
      for (const peerShift of peerShifts.slice(0, 3)) {
        const trial = shifts.map((s) =>
          s.id === overShift.id
            ? { ...s, workerId: peer.id }
            : s.id === peerShift.id
              ? { ...s, workerId: overId }
              : s,
        );
        const gain = round(computeFairness(trial, zones, workersList, false).index - index, 1);
        if (gain > 0.05 && (!best || gain > best.fairnessGain)) {
          const peerLen = hoursBetween(peerShift.startTime, peerShift.endTime);
          best = {
            fromWorkerId: overId,
            fromWorker: overShift.workerName,
            toWorkerId: peer.id,
            toWorker: peer.fullName,
            shiftTitle: `${overShift.title} ↔ ${peerShift.title}`,
            hoursDelta: round(shiftLen - peerLen, 1),
            fairnessGain: gain,
            label: `Swap ${overShift.title} (${fromFirst}) ↔ ${peerShift.title} (${toFirst}): +${gain} pts fairness`,
          };
        }
      }
    }
    if (best) suggestions.push(best);
  }

  return {
    index,
    spread,
    overtimeWorkers,
    topZones,
    distribution,
    suggestions,
  };
}

export function initials(name: string): string {
  const parts = name
    .replace(/^(Mang|Aling|Ate|Kuya)\s+/i, "")
    .split(" ")
    .filter(Boolean);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function avatarStyle(hue: number) {
  return {
    background: `linear-gradient(145deg, hsl(${hue} 42% 32%) 0%, hsl(${
      (hue + 28) % 360
    } 46% 20%) 100%)`,
    color: "#F8F5EE",
  };
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function seededQr(seed: string, size = 21): boolean[][] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const rnd = () => {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    return h / 4294967296;
  };
  const rows: boolean[][] = [];
  for (let y = 0; y < size; y++) {
    const row: boolean[] = [];
    for (let x = 0; x < size; x++) {
      const finder =
        (x < 7 && y < 7) || (x > size - 8 && y < 7) || (x < 7 && y > size - 8);
      row.push(finder ? rnd() > 0.3 : rnd() > 0.52);
    }
    rows.push(row);
  }
  return rows;
}
