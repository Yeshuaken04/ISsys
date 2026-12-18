import { NextResponse } from "next/server";
import { listAccessLogs } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limit = Math.min(500, Math.max(1, Number(searchParams.get("limit")) || 100));
  const logs = await listAccessLogs(limit);
  return NextResponse.json({ logs });
}
