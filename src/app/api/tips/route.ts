import { NextResponse } from "next/server";
import { createTip, getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const overview = await getOverview();
  return NextResponse.json({ tips: overview.tips });
}

export async function POST(request: Request) {
  let body: { workerId?: number; amount?: number; hours?: number; note?: string; zoneSlug?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
  if (typeof body.workerId !== "number" || body.amount === undefined) {
    return NextResponse.json(
      { ok: false, message: "workerId and amount are required." },
      { status: 422 },
    );
  }
  const result = await createTip({
    workerId: body.workerId,
    amount: Number(body.amount),
    hours: body.hours === undefined ? undefined : Number(body.hours),
    note: body.note,
    zoneSlug: body.zoneSlug,
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
