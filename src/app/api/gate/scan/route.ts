import { NextResponse } from "next/server";
import { processGateScan, recordDeviceHeartbeat } from "@/lib/data";
import { isGateDevice, requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

/**
 * Gate pass scan — the capstone's /api/scan.
 * Body: { credential, gateCode?, direction?: "auto"|"entry"|"exit", source? }
 * Auth: a signed-in operator with gate.scan, or a gate device sending
 * `Authorization: Bearer <GATE_API_SECRET>`.
 */
export async function POST(request: Request) {
  const device = isGateDevice(request);
  if (!device) {
    const guard = await requirePermission("gate.scan");
    if (!guard.ok) return guard.response;
  }

  let body: {
    credential?: unknown;
    gateCode?: unknown;
    direction?: unknown;
    source?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, allowed: false, action: "KEEP_CLOSED", result: "denied", reason: "MALFORMED", message: "Malformed payload." },
      { status: 400 },
    );
  }

  if (typeof body.credential !== "string" || !body.credential.trim()) {
    return NextResponse.json(
      { ok: false, allowed: false, action: "KEEP_CLOSED", result: "denied", reason: "VALIDATION_ERROR", message: "credential is required." },
      { status: 422 },
    );
  }
  const gateCode = body.gateCode === "GATE-01" || body.gateCode === "GATE-02" ? body.gateCode : undefined;
  const direction = body.direction === "entry" || body.direction === "exit" ? body.direction : "auto";
  const sources = ["camera", "usb_gun", "manual", "device"] as const;
  const source = device
    ? "device"
    : (sources as readonly unknown[]).includes(body.source)
      ? (body.source as (typeof sources)[number])
      : "manual";
  if (device && gateCode) recordDeviceHeartbeat(gateCode);

  const result = await processGateScan({ credential: body.credential, gateCode, direction, source });
  // Scans that were evaluated return 200 even when refused, so devices and the
  // browser read the decision from the body (action OPEN / KEEP_CLOSED).
  return NextResponse.json(result, { status: 200 });
}
