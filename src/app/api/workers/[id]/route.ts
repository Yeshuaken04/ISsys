import { NextResponse } from "next/server";
import { updateWorker, type WorkerPatch } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

const FIELDS = [
  "fullName", "phone", "role", "department", "zoneSlug", "barangay",
  "emergencyContact", "status", "rfidUid", "pin",
] as const;

/** Edit an employee's gate pass / 201 basics (capstone student CRUD). */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission("workers.manage");
  if (!guard.ok) return guard.response;
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return NextResponse.json({ ok: false, message: "Invalid id." }, { status: 400 });
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
  const patch: WorkerPatch = {};
  for (const f of FIELDS) {
    if (typeof body[f] === "string") (patch as Record<string, string>)[f] = body[f] as string;
  }
  const result = await updateWorker(id, patch);
  return NextResponse.json(
    { ok: result.ok, message: result.message, worker: result.worker ? { ...result.worker, pin: "••••" } : undefined },
    { status: result.ok ? 200 : 422 },
  );
}
