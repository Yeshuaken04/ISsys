import { NextResponse } from "next/server";
import { listGatePresence } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requirePermission("logs.view");
  if (!guard.ok) return guard.response;
  const presence = await listGatePresence();
  return NextResponse.json({ presence });
}
