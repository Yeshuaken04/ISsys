import { NextResponse } from "next/server";
import { adminDeleteUser, adminUpdateUser } from "@/lib/userAdmin";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function parseId(params: Ctx["params"]): Promise<number | null> {
  const { id } = await params;
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function PATCH(request: Request, { params }: Ctx) {
  const guard = await requirePermission("users.manage");
  if (!guard.ok) return guard.response;
  const userId = await parseId(params);
  if (!userId) return NextResponse.json({ ok: false, message: "Invalid id." }, { status: 400 });

  let body: { role?: string; active?: boolean; title?: string; name?: string; password?: string; employeeId?: number | null };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }

  const result = await adminUpdateUser(
    userId,
    {
      role: body.role,
      active: typeof body.active === "boolean" ? body.active : undefined,
      title: body.title,
      name: body.name,
      password: body.password,
      employeeId: body.employeeId === null ? null : typeof body.employeeId === "number" ? body.employeeId : undefined,
    },
    guard.session.email,
  );
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const guard = await requirePermission("users.manage");
  if (!guard.ok) return guard.response;
  const userId = await parseId(params);
  if (!userId) return NextResponse.json({ ok: false, message: "Invalid id." }, { status: 400 });
  const result = await adminDeleteUser(userId, guard.session.email);
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
