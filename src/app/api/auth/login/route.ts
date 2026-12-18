import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSession,
  sessionCookieOptions,
  verifyCredentials,
} from "@/lib/auth";
import { homeFor } from "@/lib/rbac";
import { recordAuthAudit } from "@/lib/data";

export const dynamic = "force-dynamic";

// Simple brute-force brake: 8 failed attempts per email+IP per 15 minutes.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 8;
const failures = new Map<string, { count: number; first: number }>();

function clientKey(request: Request, email: string): string {
  const ip =
    request.headers.get("x-nf-client-connection-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "local";
  return `${ip}|${email.trim().toLowerCase()}`;
}

export async function POST(request: Request) {
  let body: { email?: unknown; password?: unknown; next?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
  const email = String(body.email ?? "").slice(0, 200);
  const password = String(body.password ?? "").slice(0, 200);
  if (!email || !password) {
    return NextResponse.json({ ok: false, message: "Enter your email and password." }, { status: 422 });
  }

  const key = clientKey(request, email);
  const now = Date.now();
  const f = failures.get(key);
  if (f && now - f.first < WINDOW_MS && f.count >= MAX_FAILS) {
    const mins = Math.ceil((WINDOW_MS - (now - f.first)) / 60000);
    return NextResponse.json(
      { ok: false, message: `Too many failed attempts. Try again in ${mins} min.` },
      { status: 429 },
    );
  }

  const result = await verifyCredentials(email, password);
  if (!result.ok) {
    void recordAuthAudit({
      email,
      ok: false,
      reason: result.reason === "inactive" ? "account inactive" : "bad credentials",
    });
    if (result.reason === "invalid") {
      const cur = f && now - f.first < WINDOW_MS ? f : { count: 0, first: now };
      cur.count++;
      failures.set(key, cur);
      if (failures.size > 10_000) failures.clear();
    }
    return NextResponse.json(
      {
        ok: false,
        message:
          result.reason === "inactive"
            ? "This account is turned off. Ask an administrator to activate it."
            : "That email and password don't match an account.",
      },
      { status: result.reason === "inactive" ? 403 : 401 },
    );
  }
  failures.delete(key);

  const user = result.user;
  void recordAuthAudit({ email: user.email, ok: true, role: user.role });
  const { token, expiresAt } = await createSession(user);
  // Only same-site paths are honoured as a post-login destination.
  const next = typeof body.next === "string" && /^\/app(\/[\w\-/]*)?$/.test(body.next) ? body.next : null;
  const res = NextResponse.json({
    ok: true,
    user: { email: user.email, name: user.name, role: user.role, title: user.title },
    redirect: next ?? homeFor(user.role),
  });
  res.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions(request, expiresAt));
  return res;
}
