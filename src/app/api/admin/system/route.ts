import { NextResponse } from "next/server";
import { isDbEnabled, rest } from "@/db";
import { getSystemInfo } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requirePermission("system.view");
  if (!guard.ok) return guard.response;
  const info = await getSystemInfo();
  let database: { reachable: boolean; latencyMs: number | null; error?: string } = {
    reachable: !isDbEnabled,
    latencyMs: null,
  };
  if (isDbEnabled) {
    const t0 = Date.now();
    try {
      await rest("workers", { query: "select=id&limit=1" });
      database = { reachable: true, latencyMs: Date.now() - t0 };
    } catch (err) {
      database = {
        reachable: false,
        latencyMs: null,
        error: err instanceof Error ? err.message : "unreachable",
      };
    }
  }
  return NextResponse.json({
    ok: true,
    ...info,
    database,
    runtime: { node: process.version, uptimeSec: Math.round(process.uptime()) },
  });
}
