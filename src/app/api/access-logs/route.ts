import { NextResponse } from "next/server";
import { clearAccessLogs, deleteAccessLog, listAccessLogs, type AccessLogQuery } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

const RESULTS = ["allowed", "denied", "duplicate", "flagged"] as const;
const RANGES = ["today", "7d", "30d", "all"] as const;

/** GET ?limit&direction=entry|exit&result=allowed|denied|duplicate|flagged&range=today|7d|30d|all&q= */
export async function GET(request: Request) {
  const guard = await requirePermission("logs.view");
  if (!guard.ok) return guard.response;
  const sp = new URL(request.url).searchParams;
  const direction = sp.get("direction");
  const result = sp.get("result");
  const range = sp.get("range");
  const query: AccessLogQuery = {
    limit: Math.min(5000, Math.max(1, Number(sp.get("limit")) || 200)),
    direction: direction === "entry" || direction === "exit" ? direction : null,
    result: (RESULTS as readonly string[]).includes(result ?? "") ? (result as AccessLogQuery["result"]) : null,
    range: (RANGES as readonly string[]).includes(range ?? "") ? (range as AccessLogQuery["range"]) : "all",
    q: (sp.get("q") ?? "").slice(0, 80),
  };
  const { logs, total } = await listAccessLogs(query);
  return NextResponse.json({ logs, total });
}

/** DELETE ?id=123 removes one entry; ?all=true purges the log (administrators). */
export async function DELETE(request: Request) {
  const guard = await requirePermission("logs.delete");
  if (!guard.ok) return guard.response;
  const sp = new URL(request.url).searchParams;
  if (sp.get("all") === "true") {
    return NextResponse.json(await clearAccessLogs());
  }
  const id = Number(sp.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, message: "Pass ?id= or ?all=true." }, { status: 422 });
  }
  const result = await deleteAccessLog(id);
  return NextResponse.json(result, { status: result.ok ? 200 : 404 });
}
