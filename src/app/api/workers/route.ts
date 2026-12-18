import { NextResponse } from "next/server";
import { createWorker, getOverview } from "@/lib/data";
import { DEPARTMENTS, zoneSeeds } from "@/lib/seed-data";

import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requirePermission("workers.view");
  if (!guard.ok) return guard.response;
  const overview = await getOverview();
  return NextResponse.json({ workers: overview.workers });
}

/** Issues a new digital ID for a local community hire. */
export async function POST(request: Request) {
  const guard = await requirePermission("workers.manage");
  if (!guard.ok) return guard.response;
  let body: {
    fullName?: string;
    phone?: string;
    role?: string;
    zoneSlug?: string;
    department?: string;
    barangay?: string;
    dialect?: string;
    pin?: string;
    hourlyRate?: number;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }

  if (!body.fullName?.trim() || !body.role?.trim() || !body.zoneSlug) {
    return NextResponse.json(
      { ok: false, message: "Enter the name and position, and choose a zone." },
      { status: 422 },
    );
  }
  if (!zoneSeeds.some((z) => z.slug === body.zoneSlug)) {
    return NextResponse.json({ ok: false, message: "Choose a valid zone." }, { status: 422 });
  }
  const department = (DEPARTMENTS as string[]).includes(body.department ?? "") ? body.department : "Front Desk";

  const result = await createWorker({
    fullName: body.fullName.trim().slice(0, 120),
    phone: body.phone?.trim().slice(0, 32),
    role: body.role.trim().slice(0, 60),
    zoneSlug: body.zoneSlug,
    department,
    barangay: body.barangay?.trim() || undefined,
    dialect: body.dialect,
    pin: body.pin,
    hourlyRate: body.hourlyRate,
  });

  return NextResponse.json(
    { ...result, worker: result.worker ? { ...result.worker, pin: "••••" } : undefined },
    { status: result.ok ? 201 : 422 },
  );
}
