import { NextResponse } from "next/server";
import { resetDemoData } from "@/lib/data";

export const dynamic = "force-dynamic";

/** Restores the deterministic demo dataset (IS SYSTEM demo mode). */
export async function POST() {
  await resetDemoData();
  return NextResponse.json({ ok: true, message: "Demo data reset." });
}
