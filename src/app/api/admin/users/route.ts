import { NextResponse } from "next/server";
import { adminCreateUser, listManagedUsers } from "@/lib/userAdmin";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requirePermission("users.manage");
  if (!guard.ok) return guard.response;
  const users = await listManagedUsers();
  return NextResponse.json({ ok: true, users, me: guard.session.email });
}

export async function POST(request: Request) {
  const guard = await requirePermission("users.manage");
  if (!guard.ok) return guard.response;

  let body: { email?: string; name?: string; role?: string; title?: string; password?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }

  const result = await adminCreateUser({
    email: String(body.email ?? ""),
    name: String(body.name ?? ""),
    role: String(body.role ?? "staff"),
    title: String(body.title ?? ""),
    password: String(body.password ?? ""),
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
