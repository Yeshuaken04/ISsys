import { NextResponse } from "next/server";
import {
  approveAllPending,
  createShift,
  deleteShift,
  getOverview,
  optimizeShifts,
  updateShift,
  updateShiftStatus,
} from "@/lib/data";
import type { ShiftStatus } from "@/lib/types";

import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

const VALID: ShiftStatus[] = ["scheduled", "approved", "swap_requested", "conflict"];

export async function GET() {
  const guard = await requirePermission("workforce.view");
  if (!guard.ok) return guard.response;
  const overview = await getOverview();
  return NextResponse.json({
    generatedAt: overview.generatedAt,
    fairness: overview.fairness,
    shifts: overview.shifts,
  });
}

export async function PATCH(request: Request) {
  const guard = await requirePermission("workforce.manage");
  if (!guard.ok) return guard.response;
  let body: {
    id?: number;
    status?: string;
    action?: "approve_all" | "optimize";
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }

  if (body.action === "approve_all") {
    const result = await approveAllPending();
    return NextResponse.json({
      ok: result.ok,
      message: result.ok
        ? `Approved ${result.approved} pending shift${result.approved === 1 ? "" : "s"}.`
        : "Bulk approval failed.",
      approved: result.approved,
    });
  }

  if (body.action === "optimize") {
    const result = await optimizeShifts();
    return NextResponse.json(result);
  }

  // Field edits (drag to another zone, change time / employee / date)
  const fields = body as Record<string, unknown>;
  if (typeof body.id === "number" && !body.status && ["zoneSlug", "workerId", "startTime", "endTime", "shiftDate", "title"].some((k) => k in fields)) {
    const result = await updateShift(body.id, {
      zoneSlug: typeof fields.zoneSlug === "string" ? fields.zoneSlug : undefined,
      workerId: typeof fields.workerId === "number" ? fields.workerId : undefined,
      startTime: typeof fields.startTime === "string" ? fields.startTime : undefined,
      endTime: typeof fields.endTime === "string" ? fields.endTime : undefined,
      shiftDate: typeof fields.shiftDate === "string" ? fields.shiftDate : undefined,
      title: typeof fields.title === "string" ? fields.title : undefined,
    });
    return NextResponse.json(result, { status: result.ok ? 200 : 422 });
  }

  if (typeof body.id !== "number" || !VALID.includes(body.status as ShiftStatus)) {
    return NextResponse.json(
      { ok: false, message: "A shift id and a valid status are required." },
      { status: 422 },
    );
  }

  const result = await updateShiftStatus(body.id, body.status as ShiftStatus);
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}

/** Create a shift: { workerId, zoneSlug, title, shiftDate, startTime, endTime } */
export async function POST(request: Request) {
  const guard = await requirePermission("workforce.manage");
  if (!guard.ok) return guard.response;
  let b: Record<string, unknown>;
  try {
    b = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
  const result = await createShift({
    workerId: Number(b.workerId),
    zoneSlug: String(b.zoneSlug ?? ""),
    title: String(b.title ?? ""),
    shiftDate: String(b.shiftDate ?? ""),
    startTime: String(b.startTime ?? ""),
    endTime: String(b.endTime ?? ""),
  });
  return NextResponse.json(result, { status: result.ok ? 201 : 422 });
}

export async function DELETE(request: Request) {
  const guard = await requirePermission("workforce.manage");
  if (!guard.ok) return guard.response;
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return NextResponse.json({ ok: false, message: "Pass ?id=" }, { status: 422 });
  const result = await deleteShift(id);
  return NextResponse.json(result, { status: result.ok ? 200 : 404 });
}
