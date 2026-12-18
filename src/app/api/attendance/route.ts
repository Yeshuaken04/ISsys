import { NextResponse } from "next/server";
import { getOverview, recordPunch } from "@/lib/data";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { requirePermission } from "@/lib/guard";
import type { ClockPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requirePermission("workforce.view");
  if (!guard.ok) return guard.response;
  const overview = await getOverview();
  return NextResponse.json({
    generatedAt: overview.generatedAt,
    stats: overview.stats,
    attendance: overview.attendance,
  });
}

/**
 * Geofenced punch. Session-free for the worker pad (/m): a worker code must
 * then come with its 4-digit PIN, or a scanned badge credential. Operators
 * with workforce rights may punch on someone's behalf without the PIN.
 */
export async function POST(request: Request) {
  let payload: ClockPayload;
  try {
    payload = (await request.json()) as ClockPayload;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed punch payload." }, { status: 400 });
  }

  if (!payload.workerCode && !payload.workerId && !payload.credential) {
    return NextResponse.json(
      { ok: false, message: "A worker code, digital ID or scanned credential is required." },
      { status: 422 },
    );
  }

  const session = await getSession();
  const operator = session && can(session.role, "workforce.manage");
  if (!operator && !payload.credential) {
    if (!payload.pin || !/^\d{4}$/.test(String(payload.pin))) {
      return NextResponse.json(
        { ok: false, message: "Enter your 4-digit PIN to clock in or out." },
        { status: 422 },
      );
    }
  }
  if (!operator && payload.workerId && !payload.workerCode) {
    return NextResponse.json({ ok: false, message: "Use your digital ID code." }, { status: 422 });
  }

  const result = await recordPunch(payload);
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
