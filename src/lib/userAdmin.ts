import { rest } from "@/db";
import {
  destroySessionsFor,
  hashPassword,
  loadAccounts,
  memoryUsers,
  newSalt,
  usersInDb,
  type Account,
} from "@/lib/auth";
import { isRole, type AuthRole } from "@/lib/rbac";

/**
 * Account administration (capstone "Users & Roles"). Works against the
 * Postgres `users` table when Supabase is configured and against the
 * in-memory account list in demo mode, so the page is usable either way.
 */

export interface ManagedUser {
  id: number;
  email: string;
  name: string;
  role: AuthRole;
  title: string;
  active: boolean;
  createdAt: string;
  employeeId: number | null;
}

type Result = { ok: boolean; message: string };

function toManaged(a: Account): ManagedUser {
  return {
    id: a.id,
    email: a.email,
    name: a.name,
    role: a.role,
    title: a.title,
    active: a.active,
    createdAt: a.createdAt,
    employeeId: a.employeeId,
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function listManagedUsers(): Promise<ManagedUser[]> {
  const accounts = await loadAccounts();
  return accounts
    .map(toManaged)
    .sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
}

export async function adminCreateUser(input: {
  email: string;
  name: string;
  role: string;
  title: string;
  password: string;
  employeeId?: number | null;
}): Promise<Result> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 2) return { ok: false, message: "Enter the person's full name." };
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Enter a valid email address." };
  if (!isRole(input.role)) return { ok: false, message: "Choose a role." };
  if (input.password.length < 8) {
    return { ok: false, message: "Use a password with at least 8 characters." };
  }

  const accounts = await loadAccounts();
  if (accounts.some((a) => a.email === email)) {
    return { ok: false, message: `${email} already has an account.` };
  }

  const salt = newSalt();
  const record = {
    email,
    name,
    role: input.role,
    title: input.title.trim() || "Resort Staff",
    salt,
    hash: hashPassword(salt, input.password),
    active: true,
    employeeId: input.employeeId ?? null,
  };

  if (await usersInDb()) {
    const { employeeId, ...dbRecord } = record;
    await rest("users", {
      method: "POST",
      prefer: "return=minimal",
      body: { ...dbRecord, employee_id: employeeId },
    });
  } else {
    const id = Math.max(0, ...accounts.map((a) => a.id)) + 1;
    memoryUsers.set(email, { ...record, id, createdAt: new Date().toISOString(), employeeId: input.employeeId ?? null });
  }
  return { ok: true, message: `Account created for ${email}.` };
}

export async function adminUpdateUser(
  id: number,
  patch: { role?: string; active?: boolean; title?: string; name?: string; password?: string; employeeId?: number | null },
  actorEmail: string,
): Promise<Result> {
  const accounts = await loadAccounts();
  const target = accounts.find((a) => a.id === id);
  if (!target) return { ok: false, message: "That account no longer exists." };

  if (patch.role !== undefined && !isRole(patch.role)) {
    return { ok: false, message: "Choose a valid role." };
  }
  const isSelf = target.email === actorEmail;
  if (isSelf && patch.active === false) {
    return { ok: false, message: "You can't deactivate your own account." };
  }
  if (isSelf && patch.role && patch.role !== "admin" && target.role === "admin") {
    return { ok: false, message: "You can't remove your own administrator role." };
  }

  // Never leave the system without an active administrator.
  const losingAdmin =
    target.role === "admin" &&
    target.active &&
    (patch.active === false || (patch.role !== undefined && patch.role !== "admin"));
  if (losingAdmin) {
    const otherAdmins = accounts.filter((a) => a.role === "admin" && a.active && a.id !== id);
    if (otherAdmins.length === 0) {
      return { ok: false, message: "Keep at least one active administrator." };
    }
  }

  const body: Record<string, unknown> = {};
  if (patch.role) body.role = patch.role;
  if (patch.active !== undefined) body.active = patch.active;
  if (patch.title !== undefined && patch.title.trim()) body.title = patch.title.trim();
  if (patch.name !== undefined && patch.name.trim().length >= 2) body.name = patch.name.trim();
  if (patch.employeeId !== undefined) body.employee_id = patch.employeeId;
  if (patch.password) {
    if (patch.password.length < 8) {
      return { ok: false, message: "Use a password with at least 8 characters." };
    }
    const salt = newSalt();
    body.salt = salt;
    body.hash = hashPassword(salt, patch.password);
  }
  if (Object.keys(body).length === 0) return { ok: false, message: "Nothing to change." };

  if (await usersInDb()) {
    await rest("users", {
      method: "PATCH",
      query: `id=eq.${id}`,
      prefer: "return=minimal",
      body,
    });
  } else {
    const { employee_id, ...rest } = body as Record<string, unknown> & { employee_id?: number | null };
    memoryUsers.set(target.email, {
      ...target,
      ...(rest as Partial<Account>),
      ...(employee_id !== undefined ? { employeeId: employee_id } : {}),
    });
  }

  // Sign the person out everywhere when access changes.
  if (body.active === false || body.role || body.hash) {
    if (!isSelf) await destroySessionsFor(target.email);
  }

  const what =
    patch.active === false
      ? "deactivated"
      : patch.active === true
        ? "activated"
        : body.hash
          ? "password reset"
          : "updated";
  return { ok: true, message: `${target.name}: ${what}.` };
}

export async function adminDeleteUser(id: number, actorEmail: string): Promise<Result> {
  const accounts = await loadAccounts();
  const target = accounts.find((a) => a.id === id);
  if (!target) return { ok: false, message: "That account no longer exists." };
  if (target.email === actorEmail) return { ok: false, message: "You can't delete your own account." };
  if (target.role === "admin" && target.active) {
    const others = accounts.filter((a) => a.role === "admin" && a.active && a.id !== id);
    if (others.length === 0) return { ok: false, message: "Keep at least one active administrator." };
  }
  if (await usersInDb()) {
    await rest("users", { method: "DELETE", query: `id=eq.${id}`, prefer: "return=minimal" });
  } else {
    memoryUsers.delete(target.email);
  }
  await destroySessionsFor(target.email);
  return { ok: true, message: `${target.name}'s account was deleted.` };
}
