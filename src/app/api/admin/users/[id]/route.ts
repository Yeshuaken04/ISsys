import { NextResponse } from "next/server";
import { adminUpdateUser, requireAdmin } from "@/lib/userAdmin";
import type { AuthRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await requireAdmin();
  if (!admin.ok) return NextResponse.json({ ok: false, message: "Admin only." }, { status: 403 });

  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId)) {
    return NextResponse.json({ ok: false, message: "Invalid id." }, { status: 400 });
  }

  let body: { role?: string; active?: boolean; title?: string; password?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }

  const result = await adminUpdateUser(userId, {
    role: body.role as AuthRole | undefined,
    active: body.active,
    title: body.title,
    password: body.password,
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
