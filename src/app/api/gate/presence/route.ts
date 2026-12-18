import { NextResponse } from "next/server";
import { listGatePresence } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const presence = await listGatePresence();
  return NextResponse.json({ presence });
}
