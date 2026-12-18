import { NextResponse } from "next/server";
import { createTask, deleteTask, getOverview, updateTaskStatus } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

const STATUSES = ["todo", "in_progress", "done"] as const;

export async function GET() {
  const guard = await requirePermission("workforce.view");
  if (!guard.ok) return guard.response;
  const overview = await getOverview();
  return NextResponse.json({ tasks: overview.tasks });
}

export async function PATCH(request: Request) {
  const guard = await requirePermission("workforce.manage");
  if (!guard.ok) return guard.response;
  try {
    const body = (await request.json()) as { id?: number; status?: string };
    if (typeof body.id !== "number" || !(STATUSES as readonly string[]).includes(body.status ?? "")) {
      return NextResponse.json({ ok: false, message: "id and a valid status are required." }, { status: 422 });
    }
    const res = await updateTaskStatus(body.id, body.status as (typeof STATUSES)[number]);
    return NextResponse.json(res);
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
}

/** Assign a task: { title, zoneSlug, assigneeId, priority, dueTime } */
export async function POST(request: Request) {
  const guard = await requirePermission("workforce.manage");
  if (!guard.ok) return guard.response;
  let b: Record<string, unknown>;
  try {
    b = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
  const result = await createTask({
    title: String(b.title ?? ""),
    zoneSlug: String(b.zoneSlug ?? ""),
    assigneeId: Number(b.assigneeId),
    priority: (String(b.priority ?? "normal") as "urgent" | "normal" | "low"),
    dueTime: String(b.dueTime ?? ""),
  });
  return NextResponse.json(result, { status: result.ok ? 201 : 422 });
}

export async function DELETE(request: Request) {
  const guard = await requirePermission("workforce.manage");
  if (!guard.ok) return guard.response;
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return NextResponse.json({ ok: false, message: "Pass ?id=" }, { status: 422 });
  const result = await deleteTask(id);
  return NextResponse.json(result, { status: result.ok ? 200 : 404 });
}
