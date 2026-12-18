"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Search, Trash2 } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { PlateBadge } from "@/components/gate/ScanVerdict";

interface VehicleView {
  id: number;
  workerId: number;
  workerName: string;
  workerCode: string;
  department: string;
  plateNumber: string;
  vehicleType: "motorcycle" | "car" | "service_truck" | "boat";
  color: string;
  isActive: boolean;
  registeredAt: string;
  lastSeenAt: string | null;
}

const TYPE_LABEL: Record<VehicleView["vehicleType"], string> = {
  motorcycle: "Motorcycle",
  car: "Car",
  service_truck: "Service truck",
  boat: "Boat",
};

export default function VehiclePasses({
  owners,
  canManage,
}: {
  owners: { id: number; name: string; code: string }[];
  canManage: boolean;
}) {
  const [vehicles, setVehicles] = useState<VehicleView[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "revoked">("active");
  const [workerId, setWorkerId] = useState<number>(0);
  const [plate, setPlate] = useState("");
  const [type, setType] = useState<VehicleView["vehicleType"]>("motorcycle");
  const [color, setColor] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/vehicles", { cache: "no-store" });
      if (res.ok) setVehicles(((await res.json()) as { vehicles: VehicleView[] }).vehicles);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workerId, plateNumber: plate, vehicleType: type, color }),
      });
      const j = (await res.json()) as { ok: boolean; message: string };
      setMsg({ ok: j.ok, text: j.message });
      if (j.ok) {
        setPlate("");
        setColor("");
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  const patch = async (v: VehicleView, body: Record<string, unknown>) => {
    const res = await fetch(`/api/vehicles/${v.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = (await res.json()) as { ok: boolean; message: string };
    setMsg({ ok: j.ok, text: j.message });
    await load();
  };

  const remove = async (v: VehicleView) => {
    if (!window.confirm(`Delete the pass for ${v.plateNumber}? Its past gate logs stay.`)) return;
    const res = await fetch(`/api/vehicles/${v.id}`, { method: "DELETE" });
    const j = (await res.json()) as { ok: boolean; message: string };
    setMsg({ ok: j.ok, text: j.message });
    await load();
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/[\s-]/g, "");
    return vehicles.filter((v) => {
      if (status === "active" && !v.isActive) return false;
      if (status === "revoked" && v.isActive) return false;
      if (!q) return true;
      return `${v.plateNumber}${v.workerName}${v.workerCode}${v.color}${v.department}`.toLowerCase().replace(/[\s-]/g, "").includes(q);
    });
  }, [vehicles, query, status]);

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="surface-paper rounded-[10px]">
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--hairline)] p-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--fg-muted)]" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search plate, owner or color"
              className="field h-10 pl-9"
              aria-label="Search vehicles"
            />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="field h-10 w-auto" aria-label="Status">
            <option value="active">Active passes</option>
            <option value="revoked">Revoked passes</option>
            <option value="all">All passes</option>
          </select>
        </div>
        {msg ? (
          <p className={cn("border-b border-[var(--hairline)] px-4 py-2 text-[13px]", msg.ok ? "text-[#146B43]" : "text-[#9B2A22]")}>{msg.text}</p>
        ) : null}
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Plate</th>
                <th>Owner</th>
                <th>Vehicle</th>
                <th>Last at gate</th>
                <th>Status</th>
                {canManage ? <th><span className="sr-only">Actions</span></th> : null}
              </tr>
            </thead>
            <tbody>
              {loading && vehicles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center"><Loader2 className="mx-auto size-5 animate-spin" aria-label="Loading" /></td>
                </tr>
              ) : null}
              {!loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[var(--fg-muted)]">
                    {query ? "No vehicle matches that search." : "No vehicle passes in this list."}
                  </td>
                </tr>
              ) : null}
              {rows.map((v) => (
                <tr key={v.id} className={cn(!v.isActive && "opacity-60")}>
                  <td><PlateBadge plate={v.plateNumber} /></td>
                  <td>
                    <span className="block font-semibold maskable">{v.workerName}</span>
                    <span className="block text-[12px] text-[var(--fg-muted)]"><span className="font-mono">{v.workerCode}</span>{v.department ? ` · ${v.department}` : ""}</span>
                  </td>
                  <td>
                    {TYPE_LABEL[v.vehicleType]}
                    {v.color ? <span className="block text-[12px] text-[var(--fg-muted)]">{v.color}</span> : null}
                  </td>
                  <td className="whitespace-nowrap text-[13px] text-[var(--fg-muted)]">
                    {v.lastSeenAt ? `${formatDate(v.lastSeenAt)} ${new Date(v.lastSeenAt).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })}` : "Never"}
                  </td>
                  <td>
                    <span className={cn("rounded-full px-2 py-0.5 text-[12px] font-semibold", v.isActive ? "bg-[#1E8E5A]/12 text-[#146B43]" : "bg-[#C8372D]/12 text-[#9B2A22]")}>
                      {v.isActive ? "Active" : "Revoked"}
                    </span>
                  </td>
                  {canManage ? (
                    <td className="whitespace-nowrap text-right">
                      <button type="button" onClick={() => void patch(v, { isActive: !v.isActive })} className="btn btn-ghost h-8 px-2.5 text-[12.5px]">
                        {v.isActive ? "Revoke" : "Reactivate"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(v)}
                        className="ml-1 inline-grid size-8 place-items-center rounded-md text-[var(--fg-muted)] hover:bg-[#C8372D]/10 hover:text-[#9B2A22]"
                        aria-label={`Delete ${v.plateNumber}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {canManage ? (
        <form onSubmit={submit} className="surface-paper h-fit space-y-3 rounded-[10px] p-5">
          <h2 className="text-[17px] font-bold text-[var(--fg-heading)]">Issue a vehicle pass</h2>
          <p className="text-[13px] text-[var(--fg-muted)]">The plate opens the barrier for its owner, like their badge.</p>
          <label className="block text-[13.5px] font-semibold">
            Owner
            <select value={workerId} onChange={(e) => setWorkerId(Number(e.target.value))} className="field mt-1.5" required>
              <option value={0} disabled>Choose an employee</option>
              {owners.map((o) => (
                <option key={o.id} value={o.id}>{o.name} ({o.code})</option>
              ))}
            </select>
          </label>
          <label className="block text-[13.5px] font-semibold">
            Plate number
            <input value={plate} onChange={(e) => setPlate(e.target.value.toUpperCase())} placeholder="NCR-4821" className="field plate mt-1.5" required />
          </label>
          <label className="block text-[13.5px] font-semibold">
            Type
            <select value={type} onChange={(e) => setType(e.target.value as VehicleView["vehicleType"])} className="field mt-1.5">
              {Object.entries(TYPE_LABEL).map(([k, l]) => (
                <option key={k} value={k}>{l}</option>
              ))}
            </select>
          </label>
          <label className="block text-[13.5px] font-semibold">
            Color and model <span className="font-normal text-[var(--fg-muted)]">(optional)</span>
            <input value={color} onChange={(e) => setColor(e.target.value)} placeholder="Red Honda Click" className="field mt-1.5" />
          </label>
          <button type="submit" disabled={busy || !workerId || !plate.trim()} className="btn btn-primary w-full">
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />}
            Issue pass
          </button>
        </form>
      ) : null}
    </div>
  );
}
