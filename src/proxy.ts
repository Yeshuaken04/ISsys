import { NextResponse, type NextRequest } from "next/server";

/**
 * Edge gate in front of every page (Next 16 "proxy", formerly middleware).
 *
 * Mirrors the capstone's middleware: visitors without a session cookie who
 * open any /app page — or the onboarding wizard that issues digital IDs —
 * are sent to /login before the page renders. The cookie itself is
 * validated (and roles enforced) by the /app layout and every API route;
 * this layer only stops unauthenticated page loads early.
 */
const SESSION_COOKIE = "is_session";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  if (!hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  // Pass the path to the /app layout so it can enforce per-page roles.
  const headers = new Headers(request.headers);
  headers.set("x-is-pathname", pathname);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export const config = {
  matcher: ["/app/:path*"],
};
