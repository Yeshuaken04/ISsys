import { NextResponse } from "next/server";
import { pendingGateCommands } from "@/lib/data";
import { isGateDevice } from "@/lib/guard";

export const dynamic = "force-dynamic";

/**
 * Polled by the gate controller / Raspberry Pi agent:
 * GET /api/gate/commands?gate=GATE-01&after=<last command id>
 * with `Authorization: Bearer <GATE_API_SECRET>`. Doubles as a heartbeat.
 */
export async function GET(request: Request) {
  if (!isGateDevice(request)) {
    return NextResponse.json({ ok: false, message: "Device secret required." }, { status: 401 });
  }
  const sp = new URL(request.url).searchParams;
  const gate = sp.get("gate");
  if (gate !== "GATE-01" && gate !== "GATE-02") {
    return NextResponse.json({ ok: false, message: "gate must be GATE-01 or GATE-02." }, { status: 422 });
  }
  const after = Math.max(0, Number(sp.get("after")) || 0);
  const commands = await pendingGateCommands(gate, after);
  return NextResponse.json({ ok: true, commands, serverTime: new Date().toISOString() });
}
