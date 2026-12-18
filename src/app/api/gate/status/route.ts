import { NextResponse } from "next/server";
import { getGateStatus } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requirePermission("gate.scan");
  if (!guard.ok) return guard.response;
  return NextResponse.json({ ok: true, ...(await getGateStatus()) });
}
