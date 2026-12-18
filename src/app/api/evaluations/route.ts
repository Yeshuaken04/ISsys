import { NextResponse } from "next/server";
import { createEvaluation, getOverview } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

const clamp = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};

export async function GET() {
  const guard = await requirePermission("workforce.view");
  if (!guard.ok) return guard.response;
  const overview = await getOverview();
  return NextResponse.json({ evaluations: overview.evaluations });
}

export async function POST(request: Request) {
  const guard = await requirePermission("workforce.manage");
  if (!guard.ok) return guard.response;
  try {
    const body = (await request.json()) as {
      workerId?: number;
      reviewer?: string;
      period?: string;
      rating?: number;
      punctuality?: number;
      teamwork?: number;
      guestCare?: number;
      summary?: string;
    };
    if (typeof body.workerId !== "number" || !body.summary?.trim()) {
      return NextResponse.json({ ok: false, message: "Worker and summary required." }, { status: 422 });
    }
    const res = await createEvaluation({
      workerId: body.workerId,
      reviewer: body.reviewer?.trim() || guard.session.name,
      period: body.period?.trim() || "Q4 2026",
      rating: clamp(body.rating, 1, 5, 4.5),
      punctuality: clamp(body.punctuality, 0, 100, 92),
      teamwork: clamp(body.teamwork, 0, 100, 92),
      guestCare: clamp(body.guestCare, 0, 100, 94),
      summary: body.summary.trim().slice(0, 1000),
    });
    return NextResponse.json(res, { status: res.ok ? 201 : 422 });
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
}
