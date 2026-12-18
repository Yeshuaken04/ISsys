import { NextResponse } from "next/server";
import { resetDemoData } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

/** Restores the deterministic demo dataset (administrators only). */
export async function POST() {
  const guard = await requirePermission("demo.reset");
  if (!guard.ok) return guard.response;
  await resetDemoData();
  return NextResponse.json({ ok: true, message: "Demo data restored." });
}
