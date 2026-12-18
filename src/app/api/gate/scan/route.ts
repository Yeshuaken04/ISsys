import { NextResponse } from "next/server";
import { processGateScan } from "@/lib/data";

export const dynamic = "force-dynamic";

/**
 * Gate pass scan — ported from the capstone's /api/scan.
 * Accepts { credential, gateCode?, direction?: "auto"|"entry"|"exit" }.
 * Resolves badge QR/RFID/barcode or vehicle plate, auto-flips entry/exit,
 * enforces the 3.5s duplicate cooldown and 10s anti-double-toggle.
 */
export async function POST(request: Request) {
  let body: {
    credential?: string;
    gateCode?: string;
    direction?: "auto" | "entry" | "exit";
    source?: "camera" | "usb_gun" | "manual";
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, allowed: false, action: "KEEP_CLOSED", result: "denied", reason: "MALFORMED", message: "Malformed payload." },
      { status: 400 },
    );
  }

  if (!body.credential || typeof body.credential !== "string") {
    return NextResponse.json(
      { ok: false, allowed: false, action: "KEEP_CLOSED", result: "denied", reason: "VALIDATION_ERROR", message: "credential is required." },
      { status: 422 },
    );
  }

  const result = await processGateScan({
    credential: body.credential,
    gateCode: body.gateCode,
    direction: body.direction,
    source: body.source,
  });
  return NextResponse.json(result, { status: result.ok ? 200 : result.result === "duplicate" ? 409 : 403 });
}
