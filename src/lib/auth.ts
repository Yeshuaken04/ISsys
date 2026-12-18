import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

/**
 * IS SYSTEM session auth — in-memory, demo-grade.
 *
 * Passwords are stored as salted SHA-256 digests (never plaintext). Sessions
 * are random bearer tokens held in a server-side Map with a 12 h expiry and
 * mirrored into an httpOnly cookie. Swap this module for Supabase Auth / an
 * IdP later — every call site uses `getSession()` / `requireSession()`.
 */

export type AuthRole = "admin" | "supervisor" | "staff";

export interface AuthUser {
  email: string;
  name: string;
  role: AuthRole;
  title: string;
}

export interface SessionUser extends AuthUser {
  exp: number;
}

const SESSION_COOKIE = "is_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

interface Account extends AuthUser {
  salt: string;
  hash: string;
}

function digest(salt: string, password: string): string {
  return createHash("sha256").update(`${salt}:${password}`).digest("hex");
}

function account(email: string, name: string, role: AuthRole, title: string, password: string): Account {
  const salt = createHash("sha256").update(`salt:${email}`).digest("hex").slice(0, 16);
  return { email, name, role, title, salt, hash: digest(salt, password) };
}

/** Demo accounts — shown on /login as quick-fill chips. */
export const DEMO_ACCOUNTS: { email: string; password: string; label: string }[] = [
  { email: "admin@is-system.demo", password: "admin123", label: "Admin · AVEN Ops Desk" },
  { email: "supervisor@is-system.demo", password: "super123", label: "Supervisor · Shift Lead" },
  { email: "peopleops@is-system.demo", password: "ops123", label: "People Ops · HR" },
];

const ACCOUNTS: Account[] = [
  account("admin@is-system.demo", "Ate Liza Mendoza", "admin", "AVEN Operations Desk", "admin123"),
  account("supervisor@is-system.demo", "Kuya Jun Cabalza", "supervisor", "Shift Lead Console", "super123"),
  account("peopleops@is-system.demo", "Ramil Pangilinan", "staff", "People Ops & Privacy", "ops123"),
];

// globalThis survives Next.js dev-mode module duplication between route
// handlers and server components (same pattern as the CREMS demo store).
const globalForAuth = globalThis as typeof globalThis & {
  __isSystemSessions?: Map<string, SessionUser>;
};
const sessions = (globalForAuth.__isSystemSessions ??= new Map());

export function verifyCredentials(email: string, password: string): AuthUser | null {
  const found = ACCOUNTS.find((a) => a.email === email.trim().toLowerCase());
  if (!found) return null;
  if (digest(found.salt, password) !== found.hash) return null;
  return { email: found.email, name: found.name, role: found.role, title: found.title };
}

export function createSession(user: AuthUser): { token: string; expiresAt: number } {
  const token = randomBytes(24).toString("hex");
  const expiresAt = Date.now() + SESSION_TTL_MS;
  sessions.set(token, { ...user, exp: expiresAt });
  return { token, expiresAt };
}

export function destroySession(token: string): void {
  sessions.delete(token);
}

function prune(): void {
  const now = Date.now();
  for (const [k, s] of sessions) if (s.exp <= now) sessions.delete(k);
}

/** Read the current session from the request cookie jar (server components). */
export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  prune();
  const session = sessions.get(token);
  return session && session.exp > Date.now() ? session : null;
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
export const SESSION_TTL_SECONDS = Math.floor(SESSION_TTL_MS / 1000);
