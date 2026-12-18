import { NextResponse } from "next/server";
import { createEvaluation, getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const overview = await getOverview();
  return NextResponse.json({ evaluations: overview.evaluations });
}

export async function POST(request: Request) {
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
    if (!body.workerId || !body.summary) {
      return NextResponse.json({ ok: false, message: "Worker and summary required." }, { status: 422 });
    }
    const res = await createEvaluation({
      workerId: body.workerId,
      reviewer: body.reviewer ?? "Ate Liza Mendoza",
      period: body.period ?? "Q3 2026",
      rating: Number(body.rating ?? 4.5),
      punctuality: Number(body.punctuality ?? 92),
      teamwork: Number(body.teamwork ?? 92),
      guestCare: Number(body.guestCare ?? 94),
      summary: body.summary,
    });
    return NextResponse.json(res, { status: res.ok ? 201 : 422 });
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
}
