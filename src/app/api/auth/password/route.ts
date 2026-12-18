import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, createSession, sessionCookieOptions, verifyCredentials } from "@/lib/auth";
import { loadAccounts } from "@/lib/auth";
import { adminUpdateUser } from "@/lib/userAdmin";
import { requireSession } from "@/lib/guard";

export const dynamic = "force-dynamic";

/** Change your own password. Other devices are signed out; this one stays in. */
export async function POST(request: Request) {
  const guard = await requireSession();
  if (!guard.ok) return guard.response;
  let body: { current?: unknown; next?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
  const current = String(body.current ?? "");
  const next = String(body.next ?? "");
  const check = await verifyCredentials(guard.session.email, current);
  if (!check.ok) return NextResponse.json({ ok: false, message: "Your current password is wrong." }, { status: 422 });
  if (next.length < 8) return NextResponse.json({ ok: false, message: "Use at least 8 characters." }, { status: 422 });
  if (next === current) return NextResponse.json({ ok: false, message: "Choose a password you haven't used here." }, { status: 422 });

  const me = (await loadAccounts()).find((a) => a.email === guard.session.email);
  if (!me) return NextResponse.json({ ok: false, message: "Account not found." }, { status: 404 });
  const result = await adminUpdateUser(me.id, { password: next }, guard.session.email);
  if (!result.ok) return NextResponse.json(result, { status: 422 });

  // Re-issue this device's session with the new password fingerprint.
  const { token, expiresAt } = await createSession(check.user);
  (await cookies()).set(SESSION_COOKIE_NAME, token, sessionCookieOptions(request, expiresAt));
  return NextResponse.json({ ok: true, message: "Password changed. Other devices were signed out." });
}
