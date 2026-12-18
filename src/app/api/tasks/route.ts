import { NextResponse } from "next/server";
import { getOverview, updateTaskStatus } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const overview = await getOverview();
  return NextResponse.json({ tasks: overview.tasks });
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as { id?: number; status?: "todo" | "in_progress" | "done" };
    if (!body.id || !body.status) {
      return NextResponse.json({ ok: false }, { status: 422 });
    }
    const res = await updateTaskStatus(body.id, body.status);
    return NextResponse.json(res);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
