"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface Entry {
  id: number;
  actor: string;
  action: string;
  entity: string;
  entityId: string;
  detail: string;
  createdAt: string;
}

const ACTIONS: { id: string; label: string }[] = [
  { id: "all", label: "All actions" },
  { id: "login", label: "Sign-ins" },
  { id: "gate_override", label: "Manual gate" },
  { id: "punch", label: "Scans and clock-ins" },
  { id: "create", label: "Created" },
  { id: "edit", label: "Edited" },
  { id: "delete", label: "Deleted" },
  { id: "approve", label: "Approved" },
  { id: "reject", label: "Rejected / revoked" },
  { id: "import", label: "Imports" },
  { id: "export", label: "Exports" },
  { id: "settings", label: "Settings" },
];

const ACTION_TONE: Record<string, string> = {
  login: "bg-[#1E8E5A]/12 text-[#146B43]",
  gate_override: "bg-[#F0B323]/20 text-[#7A5200]",
  delete: "bg-[#C8372D]/12 text-[#9B2A22]",
  reject: "bg-[#C8372D]/12 text-[#9B2A22]",
  approve: "bg-[#1E8E5A]/12 text-[#146B43]",
  create: "bg-[#0A5C8A]/12 text-[#0A5C8A]",
  settings: "bg-[#14212B]/10 text-[var(--fg-heading)]",
};

export default function AuditLog() {
  const [action, setAction] = useState("all");
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ entries: Entry[]; total: number; pageSize: number }>({ entries: [], total: 0, pageSize: 50 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setQ(query.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [query]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ action, page: String(page), pageSize: "50" });
      if (q) qs.set("q", q);
      const res = await fetch(`/api/admin/audit?${qs}`, { cache: "no-store" });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, [action, page, q]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));

  return (
    <section className="surface-paper rounded-[10px]">
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--hairline)] p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--fg-muted)]" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search person, record or detail" className="field h-10 pl-9" aria-label="Search audit log" />
        </div>
        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          className="field h-10 w-auto"
          aria-label="Action"
        >
          {ACTIONS.map((a) => (
            <option key={a.id} value={a.id}>{a.label}</option>
          ))}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>When</th>
              <th>Who</th>
              <th>Action</th>
              <th>Record</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {loading && data.entries.length === 0 ? (
              <tr><td colSpan={5} className="py-10 text-center"><Loader2 className="mx-auto size-5 animate-spin" aria-label="Loading" /></td></tr>
            ) : null}
            {!loading && data.entries.length === 0 ? (
              <tr><td colSpan={5} className="py-10 text-center text-[var(--fg-muted)]">No audit entries match.</td></tr>
            ) : null}
            {data.entries.map((e) => (
              <tr key={e.id}>
                <td className="whitespace-nowrap tabular-nums text-[13px]">
                  {new Date(e.createdAt).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                </td>
                <td className="font-medium">{e.actor}</td>
                <td>
                  <span className={cn("rounded-full px-2 py-0.5 text-[12px] font-semibold", ACTION_TONE[e.action] ?? "bg-[var(--surface-muted)] text-[var(--fg-muted)]")}>
                    {ACTIONS.find((a) => a.id === e.action)?.label ?? e.action.replace("_", " ")}
                  </span>
                </td>
                <td className="whitespace-nowrap text-[13px]">
                  {e.entity.replace("_", " ")} <span className="font-mono text-[12.5px] text-[var(--fg-muted)]">{e.entityId}</span>
                </td>
                <td className="min-w-[260px] text-[13.5px]">{e.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-[var(--hairline)] px-4 py-3 text-[13px] text-[var(--fg-muted)]">
        <span>{data.total} entries</span>
        <div className="flex items-center gap-2">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn btn-ghost h-8 px-2" aria-label="Previous page">
            <ChevronLeft className="size-4" />
          </button>
          <span className="tabular-nums">Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="btn btn-ghost h-8 px-2" aria-label="Next page">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
