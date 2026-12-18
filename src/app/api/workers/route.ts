import { NextResponse } from "next/server";
import { createWorker, getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const overview = await getOverview();
  return NextResponse.json({ workers: overview.workers });
}

/** Issues a new digital ID for a local community hire. */
export async function POST(request: Request) {
  let body: {
    fullName?: string;
    phone?: string;
    role?: string;
    zoneSlug?: string;
    dialect?: string;
    pin?: string;
    hourlyRate?: number;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }

  if (!body.fullName || !body.role || !body.zoneSlug) {
    return NextResponse.json(
      { ok: false, message: "Name, role and zone are required to issue a digital ID." },
      { status: 422 },
    );
  }

  const result = await createWorker({
    fullName: body.fullName,
    phone: body.phone,
    role: body.role,
    zoneSlug: body.zoneSlug,
    dialect: body.dialect,
    pin: body.pin,
    hourlyRate: body.hourlyRate,
  });

  return NextResponse.json(result, { status: result.ok ? 201 : 422 });
}
