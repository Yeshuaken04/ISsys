import { NextResponse } from "next/server";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";

/** Full dashboard snapshot: zones, attendance, shifts, fairness, broadcasts. */
export async function GET() {
  const overview = await getOverview();
  return NextResponse.json(overview, {
    headers: { "Cache-Control": "no-store" },
  });
}
