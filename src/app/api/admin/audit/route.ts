import { NextResponse } from "next/server";
import { listAudit } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const guard = await requirePermission("audit.view");
  if (!guard.ok) return guard.response;
  const sp = new URL(request.url).searchParams;
  const data = await listAudit({
    action: sp.get("action") ?? "all",
    q: (sp.get("q") ?? "").slice(0, 80),
    page: Number(sp.get("page")) || 1,
    pageSize: Number(sp.get("pageSize")) || 50,
  });
  return NextResponse.json({ ok: true, ...data });
}
