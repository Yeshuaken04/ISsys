import { NextResponse } from "next/server";
import { getGateStats } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const guard = await requirePermission("logs.view");
  if (!guard.ok) return guard.response;
  const p = new URL(request.url).searchParams.get("period");
  const period = p === "7d" || p === "30d" ? p : "today";
  return NextResponse.json({ ok: true, ...(await getGateStats(period)) });
}
