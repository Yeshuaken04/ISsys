import { NextResponse } from "next/server";
import { importWorkers, type WorkerImportRow } from "@/lib/data";

import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

/**
 * Bulk worker onboarding. Accepts `{ rows: [...] }` (or a bare array) and
 * returns per-row validation errors alongside the committed batch.
 */
export async function POST(request: Request) {
  const guard = await requirePermission("workers.manage");
  if (!guard.ok) return guard.response;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }

  const rows = Array.isArray(body)
    ? (body as WorkerImportRow[])
    : ((body as { rows?: WorkerImportRow[] })?.rows ?? null);

  if (!Array.isArray(rows)) {
    return NextResponse.json(
      { ok: false, message: "Expected { rows: [...] } or a JSON array of worker rows." },
      { status: 422 },
    );
  }

  const result = await importWorkers(rows);
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
