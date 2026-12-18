import { NextResponse } from "next/server";
import { createBroadcast, getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const overview = await getOverview();
  return NextResponse.json({ broadcasts: overview.broadcasts });
}

export async function POST(request: Request) {
  let body: { title?: string; body?: string; severity?: string; zoneSlug?: string | null };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }

  if (!body.title || !body.body) {
    return NextResponse.json(
      { ok: false, message: "A broadcast needs a title and a message." },
      { status: 422 },
    );
  }

  const result = await createBroadcast({
    title: body.title,
    body: body.body,
    severity: body.severity,
    zoneSlug: body.zoneSlug ?? null,
  });

  return NextResponse.json(result, { status: result.ok ? 201 : 422 });
}
