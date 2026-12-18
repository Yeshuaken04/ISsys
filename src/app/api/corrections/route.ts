import { NextResponse } from "next/server";
import { createCorrection, getOverview, updateCorrectionStatus } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET() {
  const guard = await requirePermission("workforce.view");
  if (!guard.ok) return guard.response;
  const overview = await getOverview();
  return NextResponse.json({ corrections: overview.corrections });
}

export async function POST(request: Request) {
  const guard = await requirePermission("workforce.view");
  if (!guard.ok) return guard.response;
  try {
    const body = (await request.json()) as {
      workerId?: number;
      attendanceDate?: string;
      requestedIn?: string;
      requestedOut?: string;
      reason?: string;
    };
    if (typeof body.workerId !== "number" || !body.reason?.trim()) {
      return NextResponse.json({ ok: false, message: "Worker and reason required." }, { status: 422 });
    }
    const attendanceDate = body.attendanceDate ?? new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);
    const requestedIn = body.requestedIn ?? "06:00";
    const requestedOut = body.requestedOut ?? "14:00";
    if (!DATE.test(attendanceDate) || !TIME.test(requestedIn) || !TIME.test(requestedOut)) {
      return NextResponse.json({ ok: false, message: "Use YYYY-MM-DD and HH:MM." }, { status: 422 });
    }
    const result = await createCorrection({
      workerId: body.workerId,
      attendanceDate,
      requestedIn,
      requestedOut,
      reason: body.reason.trim().slice(0, 500),
    });
    return NextResponse.json(result, { status: result.ok ? 201 : 422 });
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const guard = await requirePermission("workforce.manage");
  if (!guard.ok) return guard.response;
  try {
    const body = (await request.json()) as { id?: number; status?: "approved" | "rejected" };
    if (typeof body.id !== "number" || (body.status !== "approved" && body.status !== "rejected")) {
      return NextResponse.json({ ok: false, message: "Valid id and status required." }, { status: 422 });
    }
    const result = await updateCorrectionStatus(body.id, body.status);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
}
