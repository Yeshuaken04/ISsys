import { describe, expect, it } from "vitest";
import { classifyClockIn, fmtMin, overtimeMinutes, SHIFTS, weekStart } from "./domain";
import { checkConflicts, computeFairness, suggestSwaps, type ShiftLite } from "./fairness";

describe("attendance rules", () => {
  const start = SHIFTS.madaling.start;
  it("treats clock-ins inside the 10-minute grace as on time", () => {
    expect(classifyClockIn(start, start + 10)).toMatchObject({ status: "present", lateMin: 0 });
  });
  it("marks late after the grace period", () => {
    expect(classifyClockIn(start, start + 11)).toMatchObject({ status: "late", lateMin: 11, pastAbsentThreshold: false });
  });
  it("flags clock-ins beyond 60 minutes as past the absent threshold", () => {
    expect(classifyClockIn(start, start + 75).pastAbsentThreshold).toBe(true);
  });
  it("only counts overtime 30 minutes after scheduled end", () => {
    const end = SHIFTS.hapunan.end;
    expect(overtimeMinutes(end, end + 30)).toBe(0);
    expect(overtimeMinutes(end, end + 45)).toBe(45);
  });
  it("formats minutes as 12-hour time", () => {
    expect(fmtMin(300)).toBe("5:00 AM");
    expect(fmtMin(1380)).toBe("11:00 PM");
  });
  it("finds the Monday of a week", () => {
    expect(weekStart("2025-04-12")).toBe("2025-04-07");
  });
});

let id = 1;
const mk = (employeeId: number, date: string, shiftKey: ShiftLite["shiftKey"]): ShiftLite => ({ id: id++, employeeId, date, shiftKey, zone: "Beach" });

describe("conflict detection", () => {
  it("detects double-booking", () => {
    const s = [mk(1, "2025-04-07", "madaling")];
    expect(checkConflicts(s, 1, "2025-04-07", "hapunan").join()).toMatch(/Double-booking/);
  });
  it("detects rest shorter than 10 hours", () => {
    const s = [mk(1, "2025-04-07", "hapunan")]; // ends 11 PM
    expect(checkConflicts(s, 1, "2025-04-08", "madaling").join()).toMatch(/rest/);
  });
  it("allows a clean assignment", () => {
    const s = [mk(1, "2025-04-07", "madaling")];
    expect(checkConflicts(s, 1, "2025-04-08", "madaling")).toEqual([]);
  });
  it("enforces the weekly cap of 48 hours", () => {
    const days = ["07", "08", "09", "10", "11", "12"].map((d) => mk(1, `2025-04-${d}`, "tanghali"));
    expect(checkConflicts(days, 1, "2025-04-13", "tanghali").join()).toMatch(/Weekly cap/);
  });
});

describe("fairness index", () => {
  it("is 100 when everyone carries the same load", () => {
    const shifts = [mk(1, "2025-04-07", "tanghali"), mk(2, "2025-04-07", "tanghali")];
    expect(computeFairness(shifts, [1, 2]).teamIndex).toBeCloseTo(100, 5);
  });
  it("drops when one person carries most shifts, and rebalancing improves it", () => {
    const shifts = [
      ...["07", "08", "09", "10", "11"].map((d) => mk(1, `2025-04-${d}`, "tanghali")),
      mk(2, "2025-04-07", "tanghali"),
    ];
    const before = computeFairness(shifts, [1, 2]).teamIndex;
    expect(before).toBeLessThan(80);
    const swaps = suggestSwaps(shifts, [{ id: 1, department: "Lifeguard" }, { id: 2, department: "Lifeguard" }], 3);
    expect(swaps.length).toBeGreaterThan(0);
    expect(swaps[0].fromId).toBe(1);
    expect(swaps[0].pointsDelta).toBeGreaterThan(0);
  });
});
