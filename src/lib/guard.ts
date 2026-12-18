import { AsyncLocalStorage } from "node:async_hooks";
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getSession, type SessionUser } from "@/lib/auth";
import { can, type Permission } from "@/lib/rbac";

/**
 * Server-side API guards. Every /api route (except sign-in, public
 * registration links, the worker clock-in pad and health) calls one of these
 * before touching data — the capstone's "the UI only hides what the server
 * would refuse" rule.
 */

interface RequestActor {
  name: string;
  email: string;
  role: string;
}

const actorStore = new AsyncLocalStorage<RequestActor>();

/** Who is acting in the current request — used for audit log entries. */
export function currentActor(): RequestActor | undefined {
  return actorStore.getStore();
}

function setActor(actor: RequestActor) {
  actorStore.enterWith(actor);
}

export type GuardResult =
  | { ok: true; session: SessionUser }
  | { ok: false; response: NextResponse };

export async function requireSession(): Promise<GuardResult> {
  const session = await getSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, message: "Sign in to continue." },
        { status: 401 },
      ),
    };
  }
  setActor({ name: session.name, email: session.email, role: session.role });
  return { ok: true, session };
}

export async function requirePermission(permission: Permission): Promise<GuardResult> {
  const base = await requireSession();
  if (!base.ok) return base;
  if (!can(base.session.role, permission)) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, message: "Your role doesn't allow this action." },
        { status: 403 },
      ),
    };
  }
  return base;
}

/**
 * Gate hardware (Raspberry Pi agent / controller bridge) authenticates with
 * `Authorization: Bearer <GATE_API_SECRET>`. Returns false when the header is
 * missing, the secret is unset, or it doesn't match.
 */
export function isGateDevice(request: Request): boolean {
  const secret = process.env.GATE_API_SECRET;
  if (!secret || secret.length < 16) return false;
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return false;
  const a = Buffer.from(match[1]);
  const b = Buffer.from(secret);
  const ok = a.length === b.length && timingSafeEqual(a, b);
  if (ok) setActor({ name: "Gate device", email: "device", role: "device" });
  return ok;
}

/** Session with `permission`, or a gate device holding the API secret. */
export async function requireOperatorOrDevice(
  request: Request,
  permission: Permission,
): Promise<GuardResult | { ok: true; session: null }> {
  if (isGateDevice(request)) return { ok: true, session: null };
  return requirePermission(permission);
}
