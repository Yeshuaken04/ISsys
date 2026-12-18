import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { isDbEnabled, rest } from "@/db";
import { isRole, type AuthRole } from "@/lib/rbac";

export type { AuthRole } from "@/lib/rbac";

/**
 * IS SYSTEM session auth.
 *
 * Passwords are stored as salted SHA-256 digests (never plaintext). Accounts
 * live in the Postgres `users` table (via PostgREST) so they survive deploys;
 * without Supabase they fall back to per-process memory (demo mode).
 * Sessions are signed httpOnly cookies — see createSession.
 *
 * Every session read re-checks that the account still exists, is active and
 * still has the same role — deactivating or demoting a user takes effect on
 * their next request instead of when the 12 h cookie expires.
 */

export interface AuthUser {
  email: string;
  name: string;
  role: AuthRole;
  title: string;
  /** Linked employee (workers.id) — drives the FR-14 self-service portal. */
  employeeId: number | null;
}

export interface SessionUser extends AuthUser {
  exp: number;
}

const SESSION_COOKIE = "is_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export interface Account extends AuthUser {
  id: number;
  salt: string;
  hash: string;
  active: boolean;
  createdAt: string;
}

export function hashPassword(salt: string, password: string): string {
  return createHash("sha256").update(`${salt}:${password}`).digest("hex");
}

/** Random per-account salt for new passwords. */
export function newSalt(): string {
  return randomBytes(8).toString("hex");
}

/** Deterministic salt used by the built-in seed accounts. */
function seedSalt(email: string): string {
  return createHash("sha256").update(`salt:${email}`).digest("hex").slice(0, 16);
}

function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ba.length === bb.length && ba.length > 0 && timingSafeEqual(ba, bb);
}

function seedAccount(
  id: number,
  email: string,
  name: string,
  role: AuthRole,
  title: string,
  password: string,
): Account {
  const salt = seedSalt(email);
  return {
    id,
    email,
    name,
    role,
    title,
    salt,
    hash: hashPassword(salt, password),
    active: true,
    createdAt: new Date(0).toISOString(),
    employeeId: null,
  };
}

/** Built-in back-office logins, seeded into an empty `users` table. */
const SEED_ACCOUNTS: Account[] = [
  seedAccount(1, "admin@is-system.demo", "Ate Liza Mendoza", "admin", "Operations Desk", "admin123"),
  seedAccount(2, "supervisor@is-system.demo", "Kuya Jun Cabalza", "supervisor", "Shift Lead", "super123"),
  seedAccount(3, "guard@is-system.demo", "Mang Rodel Bautista", "guard", "Main Gate Guard", "guard123"),
  seedAccount(4, "peopleops@is-system.demo", "Ramil Pangilinan", "staff", "People Ops & Privacy", "ops123"),
];

interface UserRow {
  id: number;
  email: string;
  name: string;
  role: string;
  title: string;
  salt: string;
  hash: string;
  active: boolean;
  created_at: string;
  employee_id: number | null;
}

function rowToAccount(r: UserRow): Account {
  return {
    id: r.id,
    email: r.email,
    name: r.name,
    role: isRole(r.role) ? r.role : "staff",
    title: r.title,
    salt: r.salt,
    hash: r.hash,
    active: r.active,
    createdAt: r.created_at,
    employeeId: r.employee_id ?? null,
  };
}

// globalThis survives Next.js dev-mode module duplication between route
// handlers and server components. Used only when the DB is unavailable.
const globalForAuth = globalThis as typeof globalThis & {
  __isSystemUsers?: Map<string, Account>;
};
export const memoryUsers = (globalForAuth.__isSystemUsers ??= new Map(
  SEED_ACCOUNTS.map((a) => [a.email, a]),
));

let usersSeeded = false;
let dbUsersAvailable: boolean | null = null;
let dbUsersCheckedAt = 0;

/** True when accounts are stored in Postgres (table exists and reachable). */
export async function usersInDb(): Promise<boolean> {
  if (!isDbEnabled) return false;
  if (dbUsersAvailable === true) return true;
  // Re-probe every 30 s while unreachable so a flaky network or a freshly
  // created table doesn't pin the app to memory mode until restart.
  if (dbUsersAvailable === false && Date.now() - dbUsersCheckedAt < 30_000) return false;
  dbUsersCheckedAt = Date.now();
  try {
    await rest("users", { query: "select=id&limit=1" });
    dbUsersAvailable = true;
  } catch {
    dbUsersAvailable = false;
  }
  return dbUsersAvailable;
}

/** All accounts (active and inactive). Seeds the built-ins on first use. */
export async function loadAccounts(): Promise<Account[]> {
  if (!(await usersInDb())) return [...memoryUsers.values()];
  let rows: UserRow[];
  try {
    rows = await rest<UserRow[]>("users", {
      query: "select=id,email,name,role,title,salt,hash,active,created_at,employee_id&order=created_at.desc",
    });
  } catch {
    return [...memoryUsers.values()];
  }
  if (rows.length === 0 && !usersSeeded) {
    usersSeeded = true;
    await rest("users", {
      method: "POST",
      prefer: "return=minimal",
      body: SEED_ACCOUNTS.map((a) => ({
        email: a.email,
        name: a.name,
        role: a.role,
        title: a.title,
        salt: a.salt,
        hash: a.hash,
        active: true,
      })),
    });
    return loadAccounts();
  }
  return rows.map(rowToAccount);
}

async function findAccount(email: string): Promise<Account | null> {
  const clean = email.trim().toLowerCase();
  if (!(await usersInDb())) return memoryUsers.get(clean) ?? null;
  let rows: UserRow[];
  try {
    rows = await rest<UserRow[]>("users", {
      query: `email=eq.${encodeURIComponent(clean)}&select=id,email,name,role,title,salt,hash,active,created_at,employee_id&limit=1`,
    });
  } catch {
    return memoryUsers.get(clean) ?? null;
  }
  if (rows.length === 0) {
    // Make sure the seed accounts exist on a fresh database.
    if (!usersSeeded) {
      await loadAccounts();
      try {
        const again = await rest<UserRow[]>("users", {
          query: `email=eq.${encodeURIComponent(clean)}&select=id,email,name,role,title,salt,hash,active,created_at,employee_id&limit=1`,
        });
        return again[0] ? rowToAccount(again[0]) : null;
      } catch {
        return memoryUsers.get(clean) ?? null;
      }
    }
    return null;
  }
  return rowToAccount(rows[0]);
}

export type VerifyResult =
  | { ok: true; user: AuthUser }
  | { ok: false; reason: "invalid" | "inactive" };

export async function verifyCredentials(email: string, password: string): Promise<VerifyResult> {
  const found = await findAccount(email);
  if (!found || !safeEqualHex(hashPassword(found.salt, password), found.hash)) {
    return { ok: false, reason: "invalid" };
  }
  if (!found.active) return { ok: false, reason: "inactive" };
  return {
    ok: true,
    user: { email: found.email, name: found.name, role: found.role, title: found.title, employeeId: found.employeeId },
  };
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export type RegisterResult = { ok: true; message: string } | { ok: false; message: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Public self-registration. Same rule as the capstone: new sign-ups start
 * deactivated with the lowest role, and have no access until an
 * administrator activates them from User accounts.
 */
export async function registerUser(input: RegisterInput): Promise<RegisterResult> {
  const name = input.name.trim().replace(/\s+/g, " ");
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (name.length < 2) return { ok: false, message: "Enter your full name." };
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Enter a valid email address." };
  if (password.length < 8) return { ok: false, message: "Use a password with at least 8 characters." };

  if (await findAccount(email)) {
    return { ok: false, message: "An account with this email already exists. Sign in instead." };
  }

  const salt = newSalt();
  const record = {
    email,
    name,
    role: "staff" as AuthRole,
    title: "Resort Staff",
    salt,
    hash: hashPassword(salt, password),
    active: false,
  };

  if (await usersInDb()) {
    await rest("users", { method: "POST", prefer: "return=minimal", body: record });
  } else {
    const nextId = Math.max(0, ...[...memoryUsers.values()].map((u) => u.id)) + 1;
    memoryUsers.set(email, { ...record, id: nextId, createdAt: new Date().toISOString(), employeeId: null });
  }
  return {
    ok: true,
    message: "Account created. An administrator has to activate it before you can sign in.",
  };
}

/*
 * Sessions are signed tokens (HMAC-SHA256), not server-side rows. Any server
 * instance can verify them — on Netlify every request may hit a different
 * function instance, and an in-memory session table there sent people
 * straight back to /login after signing in. The token carries a short
 * fingerprint of the password hash, so a password reset signs the account
 * out everywhere; deactivation and role changes apply on the next request
 * because getSession re-reads the account.
 */

function sessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    (process.env.SUPABASE_SECRET_KEY
      ? createHash("sha256").update(`is-session:${process.env.SUPABASE_SECRET_KEY}`).digest("hex")
      : "is-system-local-demo-session-secret-change-me")
  );
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

function sign(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

interface TokenPayload {
  e: string; // email
  x: number; // expiry (ms)
  p: string; // password fingerprint
}

function fingerprint(hash: string): string {
  return hash.slice(0, 12);
}

export async function createSession(user: AuthUser): Promise<{ token: string; expiresAt: number }> {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const account = await findAccount(user.email);
  const payload: TokenPayload = { e: user.email, x: expiresAt, p: fingerprint(account?.hash ?? "") };
  const body = b64url(JSON.stringify(payload));
  return { token: `${body}.${sign(body)}`, expiresAt };
}

/** Stateless tokens are invalidated by clearing the cookie (see logout). */
export async function destroySession(_token: string): Promise<void> {
  void _token;
}

/** Password resets change the fingerprint, which revokes old tokens. */
export async function destroySessionsFor(_email: string): Promise<void> {
  void _email;
}

function readToken(token: string): TokenPayload | null {
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = sign(body);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as TokenPayload;
    if (typeof payload.e !== "string" || typeof payload.x !== "number") return null;
    if (payload.x <= Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Read the current session from the request cookie jar. */
export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = readToken(token);
  if (!payload) return null;

  let account: Account | null;
  try {
    account = await findAccount(payload.e);
  } catch {
    return null;
  }
  if (!account || !account.active) return null;
  if (payload.p !== fingerprint(account.hash)) return null;
  return {
    email: account.email,
    name: account.name,
    role: account.role,
    title: account.title,
    employeeId: account.employeeId,
    exp: payload.x,
  };
}

/** Cookie options: `secure` only when the request actually came over HTTPS. */
export function sessionCookieOptions(request: Request, expiresAt: number) {
  const proto =
    request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol.replace(":", "");
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: proto === "https",
    path: "/",
    expires: new Date(expiresAt),
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
export const SESSION_TTL_SECONDS = Math.floor(SESSION_TTL_MS / 1000);
