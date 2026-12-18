import { NextResponse } from "next/server";
import { createCorrection, getOverview, updateCorrectionStatus } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const overview = await getOverview();
  return NextResponse.json({ corrections: overview.corrections });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      workerId?: number;
      attendanceDate?: string;
      requestedIn?: string;
      requestedOut?: string;
      reason?: string;
    };
    if (!body.workerId || !body.reason) {
      return NextResponse.json({ ok: false, message: "Worker and reason required." }, { status: 422 });
    }
    const result = await createCorrection({
      workerId: body.workerId,
      attendanceDate: body.attendanceDate ?? new Date().toISOString().slice(0, 10),
      requestedIn: body.requestedIn ?? "06:00",
      requestedOut: body.requestedOut ?? "14:00",
      reason: body.reason,
    });
    return NextResponse.json(result, { status: result.ok ? 201 : 422 });
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as { id?: number; status?: "approved" | "rejected" };
    if (!body.id || (body.status !== "approved" && body.status !== "rejected")) {
      return NextResponse.json({ ok: false, message: "Valid id and status required." }, { status: 422 });
    }
    const result = await updateCorrectionStatus(body.id, body.status);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
}
