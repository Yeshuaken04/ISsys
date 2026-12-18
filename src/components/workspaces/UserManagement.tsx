"use client";

import { useCallback, useEffect, useState } from "react";
import { KeyRound, Loader2, Plus, Trash2, X } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { ROLE_LABEL, ROLE_SUMMARY, ROLES, type AuthRole } from "@/lib/rbac";

interface ManagedUser {
  id: number;
  email: string;
  name: string;
  role: AuthRole;
  title: string;
  active: boolean;
  createdAt: string;
  employeeId: number | null;
}

interface WorkerOption {
  id: number;
  fullName: string;
  code: string;
}

type Msg = { ok: boolean; text: string } | null;

export default function UserManagement() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [workers, setWorkers] = useState<WorkerOption[]>([]);
  const [me, setMe] = useState("");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<Msg>(null);
  const [resetFor, setResetFor] = useState<ManagedUser | null>(null);

  const [form, setForm] = useState({ name: "", email: "", role: "guard" as AuthRole, title: "", password: "", employeeId: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      const j = (await res.json()) as { users?: ManagedUser[]; me?: string; message?: string };
      if (!res.ok) {
        setMsg({ ok: false, text: j.message ?? "Couldn't load accounts." });
        return;
      }
      setUsers(j.users ?? []);
      setMe(j.me ?? "");
      const w = (await fetch("/api/workers", { cache: "no-store" }).then((r) => r.json()).catch(() => ({}))) as {
        workers?: WorkerOption[];
      };
      setWorkers(w.workers ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, employeeId: form.employeeId ? Number(form.employeeId) : null }),
      });
      const j = (await res.json()) as { ok: boolean; message: string };
      setMsg({ ok: j.ok, text: j.message });
      if (j.ok) {
        setForm({ name: "", email: "", role: "guard", title: "", password: "", employeeId: "" });
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  const update = async (u: ManagedUser, body: Record<string, unknown>) => {
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = (await res.json()) as { ok: boolean; message: string };
    setMsg({ ok: j.ok, text: j.message });
    await load();
    return j.ok;
  };

  const remove = async (u: ManagedUser) => {
    if (!window.confirm(`Delete ${u.name}'s account (${u.email})? They will be signed out and can't sign in again.`)) return;
    const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    const j = (await res.json()) as { ok: boolean; message: string };
    setMsg({ ok: j.ok, text: j.message });
    await load();
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="surface-paper rounded-[10px]">
        <div className="border-b border-[var(--hairline)] p-4">
          <h2 className="text-[17px] font-bold text-[var(--fg-heading)]">Accounts</h2>
          <p className="text-[13px] text-[var(--fg-muted)]">
            {users.filter((u) => u.active).length} active · {users.filter((u) => !u.active).length} deactivated.
            Changing a role or deactivating takes effect on the person&apos;s next click.
          </p>
        </div>
        {msg ? <p className={cn("border-b border-[var(--hairline)] px-4 py-2 text-[13px]", msg.ok ? "text-[#146B43]" : "text-[#9B2A22]")}>{msg.text}</p> : null}
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Person</th>
                <th>Role</th>
                <th>Employee record</th>
                <th>Status</th>
                <th>Created</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {loading && users.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center"><Loader2 className="mx-auto size-5 animate-spin" aria-label="Loading" /></td></tr>
              ) : null}
              {users.map((u) => {
                const self = u.email === me;
                return (
                  <tr key={u.id} className={cn(!u.active && "opacity-70")}>
                    <td>
                      <span className="block font-semibold">{u.name}{self ? <span className="ml-1.5 text-[12px] font-normal text-[var(--fg-muted)]">(you)</span> : null}</span>
                      <span className="block text-[12.5px] text-[var(--fg-muted)]">{u.email}</span>
                      {u.title ? <span className="block text-[12px] text-[var(--fg-muted)]">{u.title}</span> : null}
                    </td>
                    <td>
                      <select
                        value={u.role}
                        disabled={self}
                        onChange={(e) => void update(u, { role: e.target.value })}
                        className="field h-9 w-auto py-1 text-[13px]"
                        aria-label={`Role for ${u.name}`}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        value={u.employeeId ?? ""}
                        disabled={self}
                        onChange={(e) => void update(u, { employeeId: e.target.value ? Number(e.target.value) : null })}
                        className="field h-9 w-auto max-w-[180px] py-1 text-[13px]"
                        aria-label={`Employee record for ${u.name}`}
                      >
                        <option value="">— not linked —</option>
                        {workers.map((w) => (
                          <option key={w.id} value={w.id}>{w.fullName} ({w.code})</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        disabled={self}
                        onClick={() => void update(u, { active: !u.active })}
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[12px] font-semibold disabled:cursor-not-allowed",
                          u.active ? "bg-[#1E8E5A]/12 text-[#146B43] hover:bg-[#1E8E5A]/20" : "bg-[#C8372D]/12 text-[#9B2A22] hover:bg-[#C8372D]/20",
                        )}
                        title={self ? "You can't deactivate yourself" : u.active ? "Click to deactivate" : "Click to activate"}
                      >
                        {u.active ? "Active" : "Deactivated"}
                      </button>
                    </td>
                    <td className="whitespace-nowrap text-[13px] text-[var(--fg-muted)]">
                      {new Date(u.createdAt).getTime() > 0 ? formatDate(u.createdAt) : "Built-in"}
                    </td>
                    <td className="whitespace-nowrap text-right">
                      <button type="button" onClick={() => setResetFor(u)} className="btn btn-ghost h-8 px-2.5 text-[12.5px]">
                        <KeyRound className="size-3.5" aria-hidden /> Reset password
                      </button>
                      {!self ? (
                        <button
                          type="button"
                          onClick={() => void remove(u)}
                          className="ml-1 inline-grid size-8 place-items-center rounded-md text-[var(--fg-muted)] hover:bg-[#C8372D]/10 hover:text-[#9B2A22]"
                          aria-label={`Delete ${u.name}`}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="space-y-5">
        <form onSubmit={create} className="surface-paper space-y-3 rounded-[10px] p-5">
          <h2 className="text-[17px] font-bold text-[var(--fg-heading)]">Create an account</h2>
          <label className="block text-[13.5px] font-semibold">
            Full name
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field mt-1.5" required />
          </label>
          <label className="block text-[13.5px] font-semibold">
            Email
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="field mt-1.5" required autoComplete="off" />
          </label>
          <label className="block text-[13.5px] font-semibold">
            Role
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as AuthRole })} className="field mt-1.5">
              {ROLES.map((r) => (
                <option key={r} value={r}>{ROLE_LABEL[r]}</option>
              ))}
            </select>
            <span className="mt-1 block text-[12.5px] font-normal text-[var(--fg-muted)]">{ROLE_SUMMARY[form.role]}</span>
          </label>
          <label className="block text-[13.5px] font-semibold">
            Employee record <span className="font-normal text-[var(--fg-muted)]">(for the self-service portal)</span>
            <select value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} className="field mt-1.5">
              <option value="">— not linked —</option>
              {workers.map((w) => (
                <option key={w.id} value={w.id}>{w.fullName} ({w.code})</option>
              ))}
            </select>
          </label>
          <label className="block text-[13.5px] font-semibold">
            Job title <span className="font-normal text-[var(--fg-muted)]">(optional)</span>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Night shift guard" className="field mt-1.5" />
          </label>
          <label className="block text-[13.5px] font-semibold">
            Temporary password
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="field mt-1.5" minLength={8} required autoComplete="new-password" />
            <span className="mt-1 block text-[12.5px] font-normal text-[var(--fg-muted)]">At least 8 characters. Share it privately.</span>
          </label>
          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />}
            Create account
          </button>
        </form>

        <section className="surface-paper rounded-[10px] p-5">
          <h2 className="text-[15px] font-bold text-[var(--fg-heading)]">What each role can do</h2>
          <dl className="mt-2 space-y-2 text-[13px]">
            {ROLES.map((r) => (
              <div key={r}>
                <dt className="font-semibold">{ROLE_LABEL[r]}</dt>
                <dd className="text-[var(--fg-muted)]">{ROLE_SUMMARY[r]}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {resetFor ? <ResetDialog user={resetFor} onClose={() => setResetFor(null)} onSave={(pw) => update(resetFor, { password: pw })} /> : null}
    </div>
  );
}

function ResetDialog({ user, onClose, onSave }: { user: ManagedUser; onClose: () => void; onSave: (pw: string) => Promise<boolean> }) {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="fixed inset-0 z-[150] grid place-items-center bg-[#14212B]/55 px-4" onClick={onClose}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const ok = await onSave(pw);
          setBusy(false);
          if (ok) onClose();
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-title"
        className="w-full max-w-sm rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--surface)] p-5 shadow-tide-lg"
      >
        <div className="flex items-start justify-between">
          <h2 id="reset-title" className="text-[17px] font-bold">Reset password</h2>
          <button type="button" onClick={onClose} className="grid size-8 place-items-center rounded-md hover:bg-[var(--surface-muted)]" aria-label="Cancel"><X className="size-4" /></button>
        </div>
        <p className="mt-1 text-[13px] text-[var(--fg-muted)]">{user.name} will be signed out on every device.</p>
        <label className="mt-4 block text-[13.5px] font-semibold">
          New password
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} required autoFocus className="field mt-1.5" autoComplete="new-password" />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
          <button type="submit" disabled={busy || pw.length < 8} className="btn btn-primary">Save password</button>
        </div>
      </form>
    </div>
  );
}
