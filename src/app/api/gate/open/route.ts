import { NextResponse } from "next/server";
import { recordGateAction } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

/**
 * Manual barrier override with a mandatory reason (capstone ManualOpenModal
 * + gate_actions). Body: { gateCode, action: "open"|"hold_open"|"close", reason }
 */
export async function POST(request: Request) {
  const guard = await requirePermission("gate.override");
  if (!guard.ok) return guard.response;
  let body: { gateCode?: unknown; action?: unknown; reason?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
  const result = await recordGateAction({
    gateCode: String(body.gateCode ?? ""),
    action: String(body.action ?? "open") as "open" | "hold_open" | "close",
    reason: String(body.reason ?? ""),
    actor: guard.session.name,
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
