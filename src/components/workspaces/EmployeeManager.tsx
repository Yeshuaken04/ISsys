"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, Pencil, Plus, Search, X } from "lucide-react";
import { DEPARTMENTS } from "@/lib/seed-data";
import { avatarStyle, cn, initials } from "@/lib/utils";
import type { Worker } from "@/lib/types";

type Zone = { slug: string; name: string };

const STATUS: Record<Worker["status"], { label: string; cls: string }> = {
  active: { label: "Active", cls: "bg-[#1E8E5A]/12 text-[#146B43]" },
  break: { label: "On break", cls: "bg-[#0A5C8A]/12 text-[#0A5C8A]" },
  on_leave: { label: "On leave", cls: "bg-[#F0B323]/20 text-[#7A5200]" },
  suspended: { label: "Suspended", cls: "bg-[#C8372D]/12 text-[#9B2A22]" },
};

interface FormState {
  fullName: string;
  phone: string;
  role: string;
  department: string;
  zoneSlug: string;
  barangay: string;
  emergencyContact: string;
  status: Worker["status"];
  rfidUid: string;
  pin: string;
}

const EMPTY: FormState = {
  fullName: "",
  phone: "",
  role: "",
  department: "Front Desk",
  zoneSlug: "gate",
  barangay: "Brgy. Look",
  emergencyContact: "",
  status: "active",
  rfidUid: "",
  pin: "",
};

export default function EmployeeManager({
  initialWorkers,
  zones,
  canManage,
}: {
  initialWorkers: Worker[];
  zones: Zone[];
  canManage: boolean;
}) {
  const [workers, setWorkers] = useState(initialWorkers);
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("all");
  const [status, setStatus] = useState<"all" | Worker["status"]>("all");
  const [editing, setEditing] = useState<Worker | "new" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const res = await fetch("/api/workers", { cache: "no-store" });
    if (res.ok) setWorkers(((await res.json()) as { workers: Worker[] }).workers);
  }, []);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workers
      .filter((w) => (dept === "all" || w.department === dept) && (status === "all" || w.status === status))
      .filter((w) =>
        !q
          ? true
          : `${w.fullName} ${w.code} ${w.role} ${w.barangay} ${w.phone} ${w.rfidUid} ${w.certifications.join(" ")}`.toLowerCase().includes(q),
      )
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [workers, query, dept, status]);

  const zoneName = (slug: string) => zones.find((z) => z.slug === slug)?.name ?? slug;

  return (
    <section className="surface-paper rounded-[10px]">
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--hairline)] p-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--fg-muted)]" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, code, position, barangay or RFID"
            className="field h-10 pl-9"
            aria-label="Search employees"
          />
        </div>
        <select value={dept} onChange={(e) => setDept(e.target.value)} className="field h-10 w-auto" aria-label="Department">
          <option value="all">All departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="field h-10 w-auto" aria-label="Status">
          <option value="all">Any status</option>
          {Object.entries(STATUS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        {canManage ? (
          <button type="button" onClick={() => setEditing("new")} className="btn btn-primary h-10">
            <Plus className="size-4" aria-hidden /> Add employee
          </button>
        ) : null}
      </div>
      <p className="border-b border-[var(--hairline)] px-4 py-2 text-[13px] text-[var(--fg-muted)]">
        {rows.length} of {workers.length} employees
        {notice ? <span className="ml-3 font-medium text-[#146B43]">{notice}</span> : null}
      </p>

      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Position</th>
              <th>Zone</th>
              <th>Gate pass</th>
              <th>Status</th>
              <th><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[var(--fg-muted)]">No employee matches these filters.</td>
              </tr>
            ) : null}
            {rows.map((w) => (
              <tr key={w.id}>
                <td>
                  <Link href={`/app/employees/${w.id}`} className="flex items-center gap-3 hover:underline">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full text-[12px] font-bold text-white" style={avatarStyle(w.avatarHue)}>
                      {initials(w.fullName)}
                    </span>
                    <span>
                      <span className="block font-semibold maskable">{w.fullName}</span>
                      <span className="block font-mono text-[12px] text-[var(--fg-muted)]">{w.code}</span>
                    </span>
                  </Link>
                </td>
                <td>
                  {w.role}
                  <span className="block text-[12px] text-[var(--fg-muted)]">{w.department}</span>
                </td>
                <td className="text-[13px]">{zoneName(w.zoneSlug)}</td>
                <td className="text-[13px]">
                  <span className="block">Badge {w.code}</span>
                  <span className="block text-[12px] text-[var(--fg-muted)]">{w.rfidUid ? <>RFID <span className="font-mono">{w.rfidUid}</span></> : "No RFID card"}</span>
                </td>
                <td>
                  <span className={cn("rounded-full px-2 py-0.5 text-[12px] font-semibold", STATUS[w.status]?.cls)}>{STATUS[w.status]?.label ?? w.status}</span>
                </td>
                <td className="text-right">
                  {canManage ? (
                    <button type="button" onClick={() => setEditing(w)} className="btn btn-ghost h-8 px-2.5 text-[12.5px]">
                      <Pencil className="size-3.5" aria-hidden /> Edit
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing ? (
        <EmployeeDialog
          worker={editing === "new" ? null : editing}
          zones={zones}
          onClose={() => setEditing(null)}
          onSaved={async (message) => {
            setEditing(null);
            setNotice(message);
            await reload();
          }}
        />
      ) : null}
    </section>
  );
}

function EmployeeDialog({
  worker,
  zones,
  onClose,
  onSaved,
}: {
  worker: Worker | null;
  zones: Zone[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [form, setForm] = useState<FormState>(
    worker
      ? {
          fullName: worker.fullName,
          phone: worker.phone,
          role: worker.role,
          department: worker.department,
          zoneSlug: worker.zoneSlug,
          barangay: worker.barangay,
          emergencyContact: worker.emergencyContact,
          status: worker.status,
          rfidUid: worker.rfidUid ?? "",
          pin: "",
        }
      : EMPTY,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      let res: Response;
      if (worker) {
        res = await fetch(`/api/workers/${worker.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
      } else {
        res = await fetch("/api/workers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        // New records take the remaining fields (RFID, contact) in a second step.
        const created = (await res.clone().json()) as { ok: boolean; worker?: { id: number } };
        if (created.ok && created.worker && (form.rfidUid || form.emergencyContact || form.status !== "active")) {
          await fetch(`/api/workers/${created.worker.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rfidUid: form.rfidUid, emergencyContact: form.emergencyContact, status: form.status }),
          });
        }
      }
      const j = (await res.json()) as { ok: boolean; message: string };
      if (!j.ok) {
        setError(j.message);
        return;
      }
      onSaved(j.message);
    } catch {
      setError("Can't reach the server. Nothing was saved.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] grid place-items-center overflow-y-auto bg-[#14212B]/55 px-4 py-8" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="emp-title"
        className="w-full max-w-2xl rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--surface)] shadow-tide-lg"
      >
        <div className="flex items-start justify-between border-b border-[var(--hairline)] p-5">
          <div>
            <h2 id="emp-title" className="text-[18px] font-bold">{worker ? `Edit ${worker.fullName}` : "Add employee"}</h2>
            <p className="text-[13px] text-[var(--fg-muted)]">
              {worker ? <>Badge code <span className="font-mono">{worker.code}</span> stays the same.</> : "A badge code (AV-####) is issued automatically."}
            </p>
          </div>
          <button type="button" onClick={onClose} className="grid size-8 place-items-center rounded-md hover:bg-[var(--surface-muted)]" aria-label="Cancel"><X className="size-4" /></button>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <label className="block text-[13.5px] font-semibold sm:col-span-2">
            Full name
            <input value={form.fullName} onChange={(e) => set({ fullName: e.target.value })} className="field mt-1.5" required placeholder="First and last name" />
          </label>
          <label className="block text-[13.5px] font-semibold">
            Position
            <input value={form.role} onChange={(e) => set({ role: e.target.value })} className="field mt-1.5" required placeholder="Lifeguard, Room attendant…" />
          </label>
          <label className="block text-[13.5px] font-semibold">
            Department
            <select value={form.department} onChange={(e) => set({ department: e.target.value })} className="field mt-1.5">
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="block text-[13.5px] font-semibold">
            Work zone
            <select value={form.zoneSlug} onChange={(e) => set({ zoneSlug: e.target.value })} className="field mt-1.5">
              {zones.map((z) => (
                <option key={z.slug} value={z.slug}>{z.name}</option>
              ))}
            </select>
          </label>
          <label className="block text-[13.5px] font-semibold">
            Mobile number
            <input value={form.phone} onChange={(e) => set({ phone: e.target.value })} className="field mt-1.5" placeholder="0917 000 0000" inputMode="tel" />
          </label>
          <label className="block text-[13.5px] font-semibold">
            Barangay
            <input value={form.barangay} onChange={(e) => set({ barangay: e.target.value })} className="field mt-1.5" />
          </label>
          <label className="block text-[13.5px] font-semibold">
            Emergency contact
            <input value={form.emergencyContact} onChange={(e) => set({ emergencyContact: e.target.value })} className="field mt-1.5" placeholder="Name · number" />
          </label>
          <label className="block text-[13.5px] font-semibold">
            Status
            <select value={form.status} onChange={(e) => set({ status: e.target.value as Worker["status"] })} className="field mt-1.5">
              {Object.entries(STATUS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
            <span className="mt-1 block text-[12px] font-normal text-[var(--fg-muted)]">Suspended employees are refused at the gate.</span>
          </label>
          <label className="block text-[13.5px] font-semibold">
            RFID card UID <span className="font-normal text-[var(--fg-muted)]">(optional)</span>
            <input
              value={form.rfidUid}
              onChange={(e) => set({ rfidUid: e.target.value.toUpperCase() })}
              className="field mt-1.5 font-mono"
              placeholder="Tap the card on a USB reader here"
              data-scanner-ignore
            />
          </label>
          <label className="block text-[13.5px] font-semibold">
            {worker ? "New 4-digit PIN" : "4-digit PIN"} {worker ? <span className="font-normal text-[var(--fg-muted)]">(leave blank to keep)</span> : null}
            <input
              value={form.pin}
              onChange={(e) => set({ pin: e.target.value.replace(/\D/g, "").slice(0, 4) })}
              className="field mt-1.5 font-mono tracking-[0.3em]"
              inputMode="numeric"
              required={!worker}
              placeholder="••••"
            />
          </label>
        </div>
        {error ? <p className="px-5 text-[13.5px] text-[#9B2A22]">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-[var(--hairline)] p-5">
          <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
          <button type="submit" disabled={busy} className="btn btn-primary">
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            {worker ? "Save changes" : "Add employee"}
          </button>
        </div>
      </form>
    </div>
  );
}
