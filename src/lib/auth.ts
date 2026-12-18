import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { isDbEnabled, rest } from "@/db";

/**
 * IS SYSTEM session auth.
 *
 * Passwords are stored as salted SHA-256 digests (never plaintext). User
 * accounts live in the Postgres `users` table (via PostgREST) so they
 * survive deploys; sessions are random bearer tokens in the `sessions`
 * table mirrored into an httpOnly cookie. When Supabase is not configured
 * both fall back to per-process memory for local demo mode.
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

function makeSalt(email: string): string {
  return createHash("sha256").update(`salt:${email}`).digest("hex").slice(0, 16);
}

function account(email: string, name: string, role: AuthRole, title: string, password: string): Account {
  const salt = makeSalt(email);
  return { email, name, role, title, salt, hash: digest(salt, password) };
}

/**
 * Built-in accounts seeded into the `users` table on first use. These are
 * the resort's back-office logins — never displayed on the sign-in page.
 */
const SEED_ACCOUNTS: Account[] = [
  account("admin@is-system.demo", "Ate Liza Mendoza", "admin", "AVEN Operations Desk", "admin123"),
  account("supervisor@is-system.demo", "Kuya Jun Cabalza", "supervisor", "Shift Lead Console", "super123"),
  account("peopleops@is-system.demo", "Ramil Pangilinan", "staff", "People Ops & Privacy", "ops123"),
];

interface UserRow {
  email: string;
  name: string;
  role: string;
  title: string;
  salt: string;
  hash: string;
  active: boolean;
}

function rowToAccount(r: UserRow): Account {
  return {
    email: r.email,
    name: r.name,
    role: r.role as AuthRole,
    title: r.title,
    salt: r.salt,
    hash: r.hash,
  };
}

// globalThis survives Next.js dev-mode module duplication between route
// handlers and server components. Used only when the DB is unavailable.
const globalForAuth = globalThis as typeof globalThis & {
  __isSystemSessions?: Map<string, SessionUser>;
  __isSystemUsers?: Map<string, Account>;
};
const memorySessions = (globalForAuth.__isSystemSessions ??= new Map());
const memoryUsers = (globalForAuth.__isSystemUsers ??= new Map(
  SEED_ACCOUNTS.map((a) => [a.email, a]),
));

let usersSeeded = false;

/** Load accounts from Postgres; seed built-ins when the table is empty. */
async function loadAccounts(): Promise<Account[] | null> {
  if (!isDbEnabled) return null;
  try {
    const rows = await rest<UserRow[]>("users", {
      query: "select=email,name,role,title,salt,hash,active",
    });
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
        })),
      });
      return SEED_ACCOUNTS;
    }
    return rows.filter((r) => r.active).map(rowToAccount);
  } catch {
    // users table may not exist yet (migration pending) — memory fallback
    return null;
  }
}

export async function verifyCredentials(email: string, password: string): Promise<AuthUser | null> {
  const clean = email.trim().toLowerCase();
  const dbAccounts = await loadAccounts();
  const found = dbAccounts
    ? dbAccounts.find((a) => a.email === clean)
    : memoryUsers.get(clean);
  if (!found) return null;
  if (digest(found.salt, password) !== found.hash) return null;
  return { email: found.email, name: found.name, role: found.role, title: found.title };
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export type RegisterResult =
  | { ok: true; user: AuthUser }
  | { ok: false; message: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Public self-registration — always creates a staff-level account. */
export async function registerUser(input: RegisterInput): Promise<RegisterResult> {
  const name = input.name.trim().replace(/\s+/g, " ");
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (name.length < 2) return { ok: false, message: "Please enter your full name." };
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Please enter a valid email address." };
  if (password.length < 8) return { ok: false, message: "Password must be at least 8 characters." };

  const salt = makeSalt(email);
  const hash = digest(salt, password);
  const title = "Resort Staff";

  if (isDbEnabled) {
    try {
      const existing = await rest<UserRow[]>("users", {
        query: `email=eq.${encodeURIComponent(email)}&select=email&limit=1`,
      });
      if (existing.length > 0) {
        return { ok: false, message: "An account with this email already exists." };
      }
      await rest("users", {
        method: "POST",
        prefer: "return=minimal",
        body: { email, name, role: "staff", title, salt, hash },
      });
      return { ok: true, user: { email, name, role: "staff", title } };
    } catch {
      // users table unreachable (migration pending) — memory fallback below
    }
  }

  if (memoryUsers.has(email)) {
    return { ok: false, message: "An account with this email already exists." };
  }
  const user: Account = { email, name, role: "staff", title, salt, hash };
  memoryUsers.set(email, user);
  return { ok: true, user: { email, name, role: "staff", title } };
}

export async function createSession(user: AuthUser): Promise<{ token: string; expiresAt: number }> {
  const token = randomBytes(24).toString("hex");
  const expiresAt = Date.now() + SESSION_TTL_MS;

  if (isDbEnabled) {
    await rest("sessions", {
      method: "POST",
      prefer: "return=minimal",
      body: {
        token,
        email: user.email,
        name: user.name,
        role: user.role,
        title: user.title,
        expires_at: new Date(expiresAt).toISOString(),
      },
    });
  } else {
    memorySessions.set(token, { ...user, exp: expiresAt });
  }
  return { token, expiresAt };
}

export async function destroySession(token: string): Promise<void> {
  if (isDbEnabled) {
    await rest("sessions", {
      method: "DELETE",
      query: `token=eq.${encodeURIComponent(token)}`,
      prefer: "return=minimal",
    });
  } else {
    memorySessions.delete(token);
  }
}

/** Read the current session from the request cookie jar (server components). */
export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  if (isDbEnabled) {
    const rows = await rest<
      { email: string; name: string; role: string; title: string; expires_at: string }[]
    >(
      "sessions",
      {
        query: `token=eq.${encodeURIComponent(token)}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&select=email,name,role,title,expires_at&limit=1`,
      },
    );
    const row = rows[0];
    if (!row) return null;
    return {
      email: row.email,
      name: row.name,
      role: row.role as AuthRole,
      title: row.title,
      exp: new Date(row.expires_at).getTime(),
    };
  }

  const now = Date.now();
  for (const [k, s] of memorySessions) if (s.exp <= now) memorySessions.delete(k);
  const session = memorySessions.get(token);
  return session && session.exp > now ? session : null;
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
export const SESSION_TTL_SECONDS = Math.floor(SESSION_TTL_MS / 1000);
