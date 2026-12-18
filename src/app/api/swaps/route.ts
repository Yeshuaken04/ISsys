import { NextResponse } from "next/server";
import {
  copyWeekShifts,
  createSwapRequest,
  decideSwap,
  getOverview,
} from "@/lib/data";

import { requirePermission, requireSession } from "@/lib/guard";
import { can } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requirePermission("workforce.view");
  if (!guard.ok) return guard.response;
  const overview = await getOverview();
  return NextResponse.json({ swaps: overview.swaps });
}

/**
 * Shift coverage ops (ported from CREMS /api/crems/operations):
 *   { action: "create", shiftId, targetWorkerId, note? }
 *   { action: "decide", id, decision: "approved" | "declined" }
 *   { action: "copy-week", startDate }
 */
export async function POST(request: Request) {
  const guard = await requireSession();
  if (!guard.ok) return guard.response;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }

  const action = String(body.action ?? "");
  if ((action === "decide" || action === "copy-week") && !can(guard.session.role, "workforce.manage")) {
    return NextResponse.json({ ok: false, message: "Only supervisors can approve swaps or copy rosters." }, { status: 403 });
  }

  if (action === "create") {
    if (typeof body.shiftId !== "number" || typeof body.targetWorkerId !== "number") {
      return NextResponse.json(
        { ok: false, message: "shiftId and targetWorkerId are required." },
        { status: 422 },
      );
    }
    const result = await createSwapRequest({
      shiftId: body.shiftId,
      targetWorkerId: body.targetWorkerId,
      note: typeof body.note === "string" ? body.note : undefined,
    });
    return NextResponse.json(result, { status: result.ok ? 200 : 422 });
  }

  if (action === "decide") {
    if (typeof body.id !== "number" || !["approved", "declined"].includes(String(body.decision))) {
      return NextResponse.json(
        { ok: false, message: "id and decision (approved|declined) are required." },
        { status: 422 },
      );
    }
    const result = await decideSwap(body.id, body.decision as "approved" | "declined");
    return NextResponse.json(result, { status: result.ok ? 200 : 422 });
  }

  if (action === "copy-week") {
    const result = await copyWeekShifts(String(body.startDate ?? ""));
    return NextResponse.json(result, { status: result.ok ? 200 : 422 });
  }

  return NextResponse.json(
    { ok: false, message: `Unknown action "${action}".` },
    { status: 422 },
  );
}
