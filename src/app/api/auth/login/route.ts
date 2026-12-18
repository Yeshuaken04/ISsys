import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  createSession,
  verifyCredentials,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }

  const user = await verifyCredentials(body.email ?? "", body.password ?? "");
  if (!user) {
    return NextResponse.json(
      { ok: false, message: "Invalid email or password." },
      { status: 401 },
    );
  }

  const { token, expiresAt } = await createSession(user);
  const res = NextResponse.json({
    ok: true,
    user: { email: user.email, name: user.name, role: user.role, title: user.title },
  });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiresAt),
    maxAge: SESSION_TTL_SECONDS,
  });
  return res;
}
