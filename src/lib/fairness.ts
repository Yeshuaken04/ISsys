import {
  RULES,
  SHIFTS,
  type ShiftKey,
  addDays,
  isHoliday,
  isWeekend,
  shiftAbs,
  shiftHours,
  weekStart,
} from "./domain";

export interface ShiftLite {
  id: number;
  employeeId: number;
  date: string;
  shiftKey: ShiftKey;
  zone: string;
}

export interface LoadMetrics {
  hours: number;
  weekend: number;
  holiday: number;
  night: number;
}

export interface EmployeeFairness {
  employeeId: number;
  metrics: LoadMetrics;
  load: number;
  /** 0–100, how close this person is to the team's average load. */
  score: number;
  /** signed % away from the team mean (positive = overloaded). */
  deviation: number;
}

export interface FairnessResult {
  perEmployee: EmployeeFairness[];
  teamIndex: number;
}

/** Weights: hours vs target 50, weekend 20, holiday 20, night 10. */
export const WEIGHTS = { hours: 0.5, weekend: 0.2, holiday: 0.2, night: 0.1 } as const;

export function loadMetrics(shifts: ShiftLite[], employeeIds: number[]): Map<number, LoadMetrics> {
  const map = new Map<number, LoadMetrics>();
  for (const id of employeeIds) map.set(id, { hours: 0, weekend: 0, holiday: 0, night: 0 });
  for (const s of shifts) {
    const m = map.get(s.employeeId);
    if (!m) continue;
    m.hours += shiftHours(s.shiftKey);
    if (isWeekend(s.date)) m.weekend += 1;
    if (isHoliday(s.date)) m.holiday += 1;
    if (SHIFTS[s.shiftKey].night) m.night += 1;
  }
  return map;
}

function mean(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}

export function computeFairness(shifts: ShiftLite[], employeeIds: number[]): FairnessResult {
  const metrics = loadMetrics(shifts, employeeIds);
  const rows = employeeIds.map((id) => ({ id, m: metrics.get(id)! }));
  const meanWeekend = mean(rows.map((r) => r.m.weekend));
  const meanHoliday = mean(rows.map((r) => r.m.holiday));
  const meanNight = mean(rows.map((r) => r.m.night));
  const ratio = (v: number, mu: number) => (mu === 0 ? 1 : v / mu);

  const loads = rows.map((r) => {
    return (
      WEIGHTS.hours * (r.m.hours / RULES.targetWeeklyHours) +
      WEIGHTS.weekend * ratio(r.m.weekend, meanWeekend) +
      WEIGHTS.holiday * ratio(r.m.holiday, meanHoliday) +
      WEIGHTS.night * ratio(r.m.night, meanNight)
    );
  });
  const mu = mean(loads);
  const variance = mean(loads.map((l) => (l - mu) ** 2));
  const std = Math.sqrt(variance);
  const teamIndex = mu === 0 ? 100 : Math.max(0, Math.min(100, 100 - (std / mu) * 100));

  const perEmployee: EmployeeFairness[] = rows.map((r, i) => {
    const deviation = mu === 0 ? 0 : ((loads[i] - mu) / mu) * 100;
    return {
      employeeId: r.id,
      metrics: r.m,
      load: loads[i],
      deviation,
      score: Math.max(0, Math.min(100, 100 - Math.abs(deviation))),
    };
  });
  return { perEmployee, teamIndex };
}

// ---------- conflicts ----------

export function checkConflicts(
  existing: ShiftLite[],
  employeeId: number,
  date: string,
  shiftKey: ShiftKey,
  ignoreShiftId?: number,
): string[] {
  const mine = existing.filter((s) => s.employeeId === employeeId && s.id !== ignoreShiftId);
  const out: string[] = [];
  if (mine.some((s) => s.date === date)) out.push("Double-booking: already has a shift that day.");
  const cand = shiftAbs(date, shiftKey);
  for (const s of mine) {
    if (s.date === date) continue;
    const other = shiftAbs(s.date, s.shiftKey);
    const gap = other.start >= cand.end ? other.start - cand.end : cand.start - other.end;
    if (gap < RULES.minRestHours * 60 && gap > -1) {
      out.push(`Less than ${RULES.minRestHours}h rest between shifts (${(gap / 60).toFixed(1)}h).`);
      break;
    }
  }
  const ws = weekStart(date);
  const we = addDays(ws, 6);
  const hours = mine
    .filter((s) => s.date >= ws && s.date <= we)
    .reduce((a, s) => a + shiftHours(s.shiftKey), 0);
  if (hours + shiftHours(shiftKey) > RULES.weeklyCapHours)
    out.push(`Weekly cap of ${RULES.weeklyCapHours}h would be exceeded.`);
  return out;
}

// ---------- rebalance suggestions ----------

export interface SwapSuggestion {
  shiftId: number;
  date: string;
  shiftKey: ShiftKey;
  fromId: number;
  toId: number;
  hoursDelta: number;
  pointsDelta: number;
}

export function suggestSwaps(
  shifts: ShiftLite[],
  employees: { id: number; department: string }[],
  max = 5,
): SwapSuggestion[] {
  const ids = employees.map((e) => e.id);
  const dept = new Map(employees.map((e) => [e.id, e.department]));
  let working = shifts.map((s) => ({ ...s }));
  const out: SwapSuggestion[] = [];

  for (let round = 0; round < max; round++) {
    const base = computeFairness(working, ids);
    const ranked = [...base.perEmployee].sort((a, b) => b.load - a.load);
    const top = ranked.slice(0, 6);
    const bottom = [...ranked].reverse().slice(0, 10);
    let best: SwapSuggestion | null = null;

    for (const a of top) {
      const aShifts = working.filter((s) => s.employeeId === a.employeeId);
      for (const b of bottom) {
        if (b.employeeId === a.employeeId) continue;
        if (dept.get(a.employeeId) !== dept.get(b.employeeId)) continue;
        for (const s of aShifts) {
          const conflicts = checkConflicts(working, b.employeeId, s.date, s.shiftKey);
          if (conflicts.length) continue;
          const trial = working.map((x) => (x.id === s.id ? { ...x, employeeId: b.employeeId } : x));
          const after = computeFairness(trial, ids);
          const delta = after.teamIndex - base.teamIndex;
          if (delta > 0.05 && (!best || delta > best.pointsDelta)) {
            best = {
              shiftId: s.id,
              date: s.date,
              shiftKey: s.shiftKey,
              fromId: a.employeeId,
              toId: b.employeeId,
              hoursDelta: shiftHours(s.shiftKey),
              pointsDelta: Math.round(delta * 10) / 10,
            };
          }
        }
      }
    }
    if (!best) break;
    out.push(best);
    const applied = best;
    working = working.map((x) => (x.id === applied.shiftId ? { ...x, employeeId: applied.toId } : x));
  }
  return out;
}
