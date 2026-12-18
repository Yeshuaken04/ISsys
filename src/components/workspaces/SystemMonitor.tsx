"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Loader2, RefreshCw, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

interface Info {
  mode: "supabase" | "memory";
  gateSecretConfigured: boolean;
  tables: { name: string; rows: number }[];
  devices: { gateCode: string; lastSeenAt: string | null }[];
  lastScanAt: string | null;
  database: { reachable: boolean; latencyMs: number | null; error?: string };
  runtime: { node: string; uptimeSec: number };
}

function ago(iso: string | null) {
  if (!iso) return "Never";
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s} s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString("en-PH");
}

function Check({ ok, title, detail }: { ok: boolean; title: string; detail: string }) {
  return (
    <li className="flex items-start gap-3 py-3">
      {ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#1E8E5A]" aria-label="OK" /> : <TriangleAlert className="mt-0.5 size-5 shrink-0 text-[#C98A0C]" aria-label="Needs attention" />}
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-[13px] text-[var(--fg-muted)]">{detail}</span>
      </span>
    </li>
  );
}

export default function SystemMonitor() {
  const [info, setInfo] = useState<Info | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkedAt, setCheckedAt] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/system", { cache: "no-store" });
      if (res.ok) setInfo(await res.json());
      setCheckedAt(Date.now());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    const id = window.setInterval(() => void load(), 30_000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(id);
    };
  }, [load]);

  if (!info) {
    return <div className="py-16 text-center"><Loader2 className="mx-auto size-6 animate-spin" aria-label="Loading" /></div>;
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="surface-paper rounded-[10px] p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[17px] font-bold text-[var(--fg-heading)]">Health checks</h2>
          <button type="button" onClick={() => void load()} className="btn btn-ghost h-8 text-[12.5px]">
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} aria-hidden /> Refresh
          </button>
        </div>
        <ul className="mt-1 divide-y divide-[var(--hairline)]">
          <Check
            ok={info.mode === "supabase" && info.database.reachable}
            title={info.mode === "supabase" ? (info.database.reachable ? "Database connected" : "Database unreachable") : "No database — demo mode"}
            detail={
              info.mode === "supabase"
                ? info.database.reachable
                  ? `Supabase answered in ${info.database.latencyMs} ms.`
                  : info.database.error ?? "Check SUPABASE_URL and SUPABASE_SECRET_KEY."
                : "Data lives in server memory and resets on restart. Set SUPABASE_URL and SUPABASE_SECRET_KEY to keep it."
            }
          />
          <Check
            ok={info.gateSecretConfigured}
            title={info.gateSecretConfigured ? "Gate device secret set" : "Gate device secret missing"}
            detail={
              info.gateSecretConfigured
                ? "Controllers authenticate with Authorization: Bearer GATE_API_SECRET."
                : "Set GATE_API_SECRET (16+ characters) so a gate controller or Raspberry Pi can scan without a browser."
            }
          />
          {info.devices.map((d) => (
            <Check
              key={d.gateCode}
              ok={Boolean(d.lastSeenAt && checkedAt - new Date(d.lastSeenAt).getTime() < 120_000)}
              title={`${d.gateCode} controller`}
              detail={d.lastSeenAt ? `Last heartbeat ${ago(d.lastSeenAt)}.` : "No controller has reported a heartbeat yet."}
            />
          ))}
          <Check ok title="Last gate scan" detail={ago(info.lastScanAt)} />
        </ul>
      </section>

      <section className="surface-paper rounded-[10px] p-5">
        <h2 className="text-[17px] font-bold text-[var(--fg-heading)]">Records</h2>
        <table className="data-table mt-2">
          <thead>
            <tr><th>Table</th><th className="text-right">Rows</th></tr>
          </thead>
          <tbody>
            {info.tables.map((t) => (
              <tr key={t.name}>
                <td className="font-mono text-[13px]">{t.name}</td>
                <td className="text-right tabular-nums">{t.rows.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[12.5px] text-[var(--fg-muted)]">
          Server: Node {info.runtime.node}, up {Math.round(info.runtime.uptimeSec / 60)} min.
        </p>
      </section>
    </div>
  );
}
