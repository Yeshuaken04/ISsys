import { NextResponse } from "next/server";
import { getOverview } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

/** Full dashboard snapshot: zones, attendance, shifts, fairness, broadcasts. */
export async function GET() {
  const guard = await requirePermission("workforce.view");
  if (!guard.ok) return guard.response;
  const overview = await getOverview();
  return NextResponse.json(overview, { headers: { "Cache-Control": "no-store" } });
}
