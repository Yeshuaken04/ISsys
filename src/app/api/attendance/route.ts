import { NextResponse } from "next/server";
import { getOverview, recordPunch } from "@/lib/data";
import type { ClockPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const overview = await getOverview();
  return NextResponse.json({
    generatedAt: overview.generatedAt,
    stats: overview.stats,
    attendance: overview.attendance,
  });
}

/**
 * Geofenced punch. Accepts a worker code (or id) plus an optional PIN and the
 * device GPS fix; the server validates the geofence, derives late / overtime
 * status from the roster and appends to the immutable attendance ledger.
 */
export async function POST(request: Request) {
  let payload: ClockPayload;
  try {
    payload = (await request.json()) as ClockPayload;
  } catch {
    return NextResponse.json(
      { ok: false, message: "Malformed punch payload." },
      { status: 400 },
    );
  }

  if (!payload.workerCode && !payload.workerId && !payload.credential) {
    return NextResponse.json(
      { ok: false, message: "A worker code, digital ID or scanned credential is required." },
      { status: 422 },
    );
  }

  const result = await recordPunch(payload);
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
