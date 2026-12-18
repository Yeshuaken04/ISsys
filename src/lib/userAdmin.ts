import { createHash } from "node:crypto";
import { isDbEnabled, rest } from "@/db";
import { getSession, type AuthRole } from "@/lib/auth";

/**
 * Admin user management — operates on the Postgres `users` table via
 * PostgREST. Falls back to an empty list when Supabase is not configured
 * (local demo mode has no persistent accounts).
 */

export interface ManagedUser {
  id: number;
  email: string;
  name: string;
  role: AuthRole;
  title: string;
  active: boolean;
  createdAt: string;
}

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
}

const ASSIGNABLE_ROLES: AuthRole[] = ["admin", "supervisor", "staff"];

export function isAdminRole(role: string | undefined): boolean {
  return role === "admin";
}

export async function requireAdmin(): Promise<{ ok: true } | { ok: false }> {
  const session = await getSession();
  return session && isAdminRole(session.role) ? { ok: true } : { ok: false };
}

function toManaged(r: UserRow): ManagedUser {
  return {
    id: r.id,
    email: r.email,
    name: r.name,
    role: r.role as AuthRole,
    title: r.title,
    active: r.active,
    createdAt: r.created_at,
  };
}

export async function listManagedUsers(): Promise<ManagedUser[]> {
  if (!isDbEnabled) return [];
  try {
    const rows = await rest<UserRow[]>("users", {
      query: "select=id,email,name,role,title,active,created_at&order=created_at.desc",
    });
    return rows.map(toManaged);
  } catch {
    return [];
  }
}

function makeSalt(email: string): string {
  return createHash("sha256").update(`salt:${email}`).digest("hex").slice(0, 16);
}

function hashPassword(salt: string, password: string): string {
  return createHash("sha256").update(`${salt}:${password}`).digest("hex");
}

export async function adminCreateUser(input: {
  email: string;
  name: string;
  role: AuthRole;
  title: string;
  password: string;
}): Promise<{ ok: boolean; message: string }> {
  if (!isDbEnabled) return { ok: false, message: "User management requires the database." };
  const email = input.email.trim().toLowerCase();
  if (!ASSIGNABLE_ROLES.includes(input.role)) return { ok: false, message: "Invalid role." };
  if (input.password.length < 8) return { ok: false, message: "Password must be at least 8 characters." };

  const salt = makeSalt(email);
  try {
    await rest("users", {
      method: "POST",
      prefer: "return=minimal",
      body: {
        email,
        name: input.name.trim(),
        role: input.role,
        title: input.title.trim() || "Resort Staff",
        salt,
        hash: hashPassword(salt, input.password),
        active: true,
      },
    });
    return { ok: true, message: `Account created for ${email}.` };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    return { ok: false, message: /duplicate|unique/i.test(msg) ? "Email already registered." : "Could not create user." };
  }
}

export async function adminUpdateUser(
  id: number,
  patch: { role?: AuthRole; active?: boolean; title?: string; password?: string },
): Promise<{ ok: boolean; message: string }> {
  if (!isDbEnabled) return { ok: false, message: "User management requires the database." };
  if (patch.role && !ASSIGNABLE_ROLES.includes(patch.role)) {
    return { ok: false, message: "Invalid role." };
  }

  const body: Record<string, unknown> = {};
  if (patch.role) body.role = patch.role;
  if (patch.active !== undefined) body.active = patch.active;
  if (patch.title) body.title = patch.title.trim();
  if (patch.password) {
    if (patch.password.length < 8) return { ok: false, message: "Password must be at least 8 characters." };
    // Password reset needs the existing salt — fetch then update hash.
    const rows = await rest<UserRow[]>("users", {
      query: `id=eq.${id}&select=salt&limit=1`,
    });
    const salt = rows[0]?.salt ?? makeSalt(`user-${id}`);
    body.salt = salt;
    body.hash = hashPassword(salt, patch.password);
  }
  if (Object.keys(body).length === 0) return { ok: false, message: "Nothing to update." };

  try {
    await rest("users", {
      method: "PATCH",
      query: `id=eq.${id}`,
      prefer: "return=minimal",
      body,
    });
    return { ok: true, message: "User updated." };
  } catch {
    return { ok: false, message: "Could not update user." };
  }
}
