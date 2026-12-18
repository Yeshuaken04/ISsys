// Shared constants + pure helpers for IS SYSTEM attendance rules.

export const RESORT = "Baybayin Cove Resort";

export const DEPARTMENTS = [
  "Lifeguard",
  "Front Desk",
  "Housekeeping",
  "Boatman",
  "Kitchen",
  "Waiter",
  "Maintenance",
  "Tour Guide",
] as const;
export type Department = (typeof DEPARTMENTS)[number];

export const ZONES = ["Beach", "Pool", "Kitchen", "Rooms", "Boats", "Gate"] as const;
export type Zone = (typeof ZONES)[number];

export const DEPT_ZONE: Record<Department, Zone> = {
  Lifeguard: "Beach",
  "Front Desk": "Gate",
  Housekeeping: "Rooms",
  Boatman: "Boats",
  Kitchen: "Kitchen",
  Waiter: "Pool",
  Maintenance: "Rooms",
  "Tour Guide": "Gate",
};

export const SHIFT_KEYS = ["madaling", "tanghali", "hapunan", "hatinggabi"] as const;
export type ShiftKey = (typeof SHIFT_KEYS)[number];

export interface ShiftDef {
  key: ShiftKey;
  name: string;
  start: number; // minutes from midnight
  end: number; // may exceed 1440 for overnight
  night: boolean;
}

export const SHIFTS: Record<ShiftKey, ShiftDef> = {
  madaling: { key: "madaling", name: "Madaling-araw Shift", start: 300, end: 780, night: false },
  tanghali: { key: "tanghali", name: "Tanghali Shift", start: 540, end: 1020, night: false },
  hapunan: { key: "hapunan", name: "Hapunan Rush", start: 900, end: 1380, night: false },
  hatinggabi: { key: "hatinggabi", name: "Hatinggabi Watch", start: 1320, end: 1800, night: true },
};

export const RULES = {
  graceMin: 10,
  absentAfterMin: 60,
  otAfterMin: 30,
  mealBreakMin: 60,
  shortBreakMin: 15,
  minRestHours: 10,
  weeklyCapHours: 48,
  targetWeeklyHours: 40,
  geofenceMeters: 150,
} as const;

export const STATUS_LABEL: Record<string, string> = {
  present: "On time",
  late: "Late",
  absent: "Absent",
  leave: "On leave",
  pending: "Upcoming",
};

// ---------- time helpers (Philippine Standard Time, UTC+8) ----------

export function phNow(): Date {
  return new Date(Date.now() + 8 * 3600 * 1000);
}

export function phToday(): string {
  return phNow().toISOString().slice(0, 10);
}

export function phNowMinutes(): number {
  const d = phNow();
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

export function dayNumber(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday */
export function weekday(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function isWeekend(date: string): boolean {
  const w = weekday(date);
  return w === 0 || w === 6;
}

const HOLIDAYS = ["01-01", "04-09", "05-01", "06-12", "08-25", "11-01", "11-30", "12-08", "12-24", "12-25", "12-30", "12-31"];
export function isHoliday(date: string): boolean {
  return HOLIDAYS.includes(date.slice(5));
}

export function weekStart(date: string): string {
  const w = weekday(date);
  return addDays(date, -((w + 6) % 7)); // Monday
}

export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function fmtMin(min: number | null | undefined): string {
  if (min === null || min === undefined) return "—";
  const m = ((min % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, "0");
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mm} ${suffix}`;
}

export function fmtDate(date: string, opts?: { long?: boolean }): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-PH", {
    timeZone: "UTC",
    weekday: opts?.long ? "long" : "short",
    month: "short",
    day: "numeric",
  });
}

export function peso(n: number): string {
  return "₱" + n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ---------- attendance rules ----------

export interface ClockClassification {
  status: "present" | "late";
  lateMin: number;
  pastAbsentThreshold: boolean;
}

export function classifyClockIn(shiftStart: number, clockInMin: number): ClockClassification {
  const diff = clockInMin - shiftStart;
  if (diff <= RULES.graceMin) return { status: "present", lateMin: 0, pastAbsentThreshold: false };
  return {
    status: "late",
    lateMin: diff,
    pastAbsentThreshold: diff > RULES.absentAfterMin,
  };
}

/** Overtime only starts counting 30 minutes after the scheduled end. */
export function overtimeMinutes(shiftEnd: number, clockOutMin: number): number {
  const diff = clockOutMin - shiftEnd;
  return diff > RULES.otAfterMin ? diff : 0;
}

export function shiftHours(key: ShiftKey): number {
  const s = SHIFTS[key];
  return (s.end - s.start) / 60;
}

export function shiftAbs(date: string, key: ShiftKey): { start: number; end: number } {
  const base = dayNumber(date) * 1440;
  const s = SHIFTS[key];
  return { start: base + s.start, end: base + s.end };
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}
