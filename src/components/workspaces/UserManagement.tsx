"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, ShieldCheck, UserCog, UserPlus, UserX } from "lucide-react";
import { StatusPill } from "@/components/motion/Overlays";
import { useToast } from "@/components/motion/Toast";
import { cn } from "@/lib/utils";
import type { AuthRole } from "@/lib/auth";

interface ManagedUser {
  id: number;
  email: string;
  name: string;
  role: AuthRole;
  title: string;
  active: boolean;
  createdAt: string;
}

const ROLES: { value: AuthRole; label: string }[] = [
  { value: "admin", label: "Admin" },
  { value: "supervisor", label: "Supervisor" },
  { value: "staff", label: "Staff" },
];

const field =
  "h-11 w-full rounded-xl border border-[var(--hairline-strong)] bg-white/60 px-3.5 text-[13px] outline-none transition focus:border-[#1F7A8C]";

export default function UserManagement() {
  const toast = useToast();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [denied, setDenied] = useState(false);
  const [loading, setLoading] = useState(true);

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<AuthRole>("staff");
  const [title, setTitle] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const [resetId, setResetId] = useState<number | null>(null);
  const [resetPassword, setResetPassword] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      if (res.status === 403) {
        setDenied(true);
        return;
      }
      const j = (await res.json()) as { users: ManagedUser[] };
      setUsers(j.users);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, role, title, password }),
      });
      const json = (await res.json()) as { ok: boolean; message: string };
      toast.push({ title: json.ok ? "Account created" : "Rejected", description: json.message, tone: json.ok ? "success" : "warning" });
      if (json.ok) {
        setEmail(""); setName(""); setTitle(""); setPassword("");
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  const patch = async (id: number, body: Record<string, unknown>, label: string) => {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as { ok: boolean; message: string };
    toast.push({ title: label, description: json.message, tone: json.ok ? "success" : "warning" });
    if (json.ok) {
      setResetId(null);
      setResetPassword("");
      await load();
    }
  };

  if (denied) {
    return (
      <section className="surface-paper rounded-[14px] p-8 text-center">
        <UserX className="mx-auto size-8 text-[var(--fg-muted)]" aria-hidden />
        <p className="mt-3 text-[14px] font-semibold text-[var(--fg-heading)]">Admins only</p>
        <p className="mt-1 text-[12.5px] text-[var(--fg-muted)]">
          Sign in with an administrator account to manage user access.
        </p>
      </section>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
      <section className="surface-paper rounded-[14px] p-6">
        <span className="tide-tag text-[#0B2A3A]">Provision access</span>
        <h3 className="mt-3 font-display text-[21px] font-semibold text-[var(--fg-heading)]">
          Create staff account
        </h3>
        <p className="mt-1.5 text-[13px] text-[var(--fg-muted)]">
          Admins issue login credentials for supervisors and staff. Public
          self-registration always creates staff-level accounts.
        </p>

        <form className="mt-5 flex flex-col gap-3" onSubmit={create}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className={field} required />
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Work email" className={field} required />
          <div className="grid grid-cols-2 gap-3">
            <select value={role} onChange={(e) => setRole(e.target.value as AuthRole)} className={field}>
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Job title" className={field} />
          </div>
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            placeholder="Temporary password (min. 8 chars)"
            className={field}
            required
            minLength={8}
          />
          <button
            type="submit"
            disabled={busy}
            className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0B2A3A] text-[13px] font-semibold text-[#F8F5EE] transition hover:bg-[#104254] disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
            Create account
          </button>
        </form>
      </section>

      <section className="surface-paper rounded-[14px] p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="tide-tag text-[#0B2A3A]">Directory</span>
            <h3 className="mt-3 font-display text-[21px] font-semibold text-[var(--fg-heading)]">
              {users.length} accounts
            </h3>
          </div>
          <UserCog className="size-5 text-[#1F7A8C]" aria-hidden />
        </div>

        {loading ? (
          <p className="mt-6 flex items-center gap-2 text-[13px] text-[var(--fg-muted)]">
            <Loader2 className="size-4 animate-spin" /> Loading accounts…
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--hairline)]">
            {users.map((u) => (
              <li key={u.id} className="py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-[var(--fg-heading)]">{u.name}</p>
                    <p className="truncate font-mono text-[11px] text-[var(--fg-muted)]">{u.email}</p>
                    <p className="text-[11px] text-[var(--fg-muted)]">{u.title || "—"}</p>
                  </div>
                  <select
                    value={u.role}
                    onChange={(e) => void patch(u.id, { role: e.target.value }, `Role → ${e.target.value}`)}
                    className="h-9 rounded-lg border border-[var(--hairline)] bg-white/60 px-2 text-[12px] font-semibold"
                    aria-label={`Role for ${u.email}`}
                  >
                    {ROLES.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                  <StatusPill
                    className={cn(
                      u.active
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : "border-rose-300 bg-rose-50 text-rose-700",
                    )}
                  >
                    {u.active ? "active" : "disabled"}
                  </StatusPill>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setResetId(resetId === u.id ? null : u.id)}
                      className="rounded-lg border border-[var(--hairline)] px-2.5 py-1.5 text-[11.5px] font-semibold text-[var(--fg-muted)] transition hover:text-[var(--fg-heading)]"
                    >
                      Reset PW
                    </button>
                    <button
                      type="button"
                      onClick={() => void patch(u.id, { active: !u.active }, u.active ? "Account disabled" : "Account enabled")}
                      className={cn(
                        "rounded-lg border px-2.5 py-1.5 text-[11.5px] font-semibold transition",
                        u.active
                          ? "border-rose-200 text-rose-600 hover:bg-rose-50"
                          : "border-emerald-200 text-emerald-700 hover:bg-emerald-50",
                      )}
                    >
                      {u.active ? "Disable" : "Enable"}
                    </button>
                  </div>
                </div>
                {resetId === u.id && (
                  <form
                    className="mt-2 flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (resetPassword.length >= 8) void patch(u.id, { password: resetPassword }, "Password reset");
                    }}
                  >
                    <input
                      type="password"
                      value={resetPassword}
                      onChange={(e) => setResetPassword(e.target.value)}
                      placeholder="New password (min. 8 chars)"
                      className="h-9 flex-1 rounded-lg border border-[var(--hairline-strong)] bg-white/60 px-3 text-[12px] outline-none focus:border-[#1F7A8C]"
                      minLength={8}
                      required
                    />
                    <button type="submit" className="rounded-lg bg-[#0B2A3A] px-3 text-[12px] font-semibold text-[#F8F5EE]">
                      Save
                    </button>
                  </form>
                )}
              </li>
            ))}
            {users.length === 0 && (
              <li className="flex items-center gap-2 py-8 text-center text-[13px] text-[var(--fg-muted)]">
                <ShieldCheck className="size-4" /> No accounts found — database may not be migrated yet.
              </li>
            )}
          </ul>
        )}
      </section>
    </div>
  );
}
