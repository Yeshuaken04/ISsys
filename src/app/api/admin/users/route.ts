import { NextResponse } from "next/server";
import { adminCreateUser, listManagedUsers, requireAdmin } from "@/lib/userAdmin";
import type { AuthRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin.ok) return NextResponse.json({ ok: false, message: "Admin only." }, { status: 403 });
  const users = await listManagedUsers();
  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return NextResponse.json({ ok: false, message: "Admin only." }, { status: 403 });

  let body: { email?: string; name?: string; role?: string; title?: string; password?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }

  const result = await adminCreateUser({
    email: body.email ?? "",
    name: body.name ?? "",
    role: (body.role ?? "staff") as AuthRole,
    title: body.title ?? "",
    password: body.password ?? "",
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
