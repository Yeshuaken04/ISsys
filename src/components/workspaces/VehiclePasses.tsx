"use client";

import { useCallback, useEffect, useState } from "react";
import { Car, Loader2, ShieldOff, ShieldCheck } from "lucide-react";
import { StatusPill } from "@/components/motion/Overlays";
import { useToast } from "@/components/motion/Toast";
import { formatDate } from "@/lib/utils";
import type { Worker } from "@/lib/types";

interface VehicleView {
  id: number;
  workerId: number;
  workerName: string;
  workerCode: string;
  plateNumber: string;
  vehicleType: "motorcycle" | "car" | "service_truck" | "boat";
  color: string;
  isActive: boolean;
  registeredAt: string;
}

const TYPE_LABEL: Record<VehicleView["vehicleType"], string> = {
  motorcycle: "Motorcycle",
  car: "Car",
  service_truck: "Service truck",
  boat: "Boat",
};

export default function VehiclePasses() {
  const toast = useToast();
  const [vehicles, setVehicles] = useState<VehicleView[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [workerId, setWorkerId] = useState<number>(0);
  const [plate, setPlate] = useState("");
  const [type, setType] = useState<VehicleView["vehicleType"]>("motorcycle");
  const [color, setColor] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [vRes, wRes] = await Promise.all([
      fetch("/api/vehicles", { cache: "no-store" }),
      fetch("/api/overview", { cache: "no-store" }),
    ]);
    if (vRes.ok) {
      const j = (await vRes.json()) as { vehicles: VehicleView[] };
      setVehicles(j.vehicles);
    }
    if (wRes.ok) {
      const j = (await wRes.json()) as { workers?: Worker[] };
      setWorkers(j.workers ?? []);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workerId || !plate.trim()) {
      toast.push({ title: "Pick an employee and enter a plate number", tone: "warning" });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workerId, plateNumber: plate.trim(), vehicleType: type, color }),
      });
      const json = (await res.json()) as { ok: boolean; message: string };
      toast.push({
        title: json.ok ? "Vehicle pass issued" : "Rejected",
        description: json.message,
        tone: json.ok ? "success" : "warning",
      });
      if (json.ok) {
        setPlate("");
        setColor("");
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (v: VehicleView) => {
    const res = await fetch(`/api/vehicles/${v.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !v.isActive }),
    });
    const json = (await res.json()) as { ok: boolean; message: string };
    toast.push({ title: json.ok ? "Updated" : "Failed", description: json.message, tone: json.ok ? "success" : "warning" });
    if (json.ok) await load();
  };

  const field =
    "h-11 w-full rounded-xl border border-[var(--hairline-strong)] bg-white/60 px-3.5 text-[13px] outline-none transition focus:border-[#1F7A8C]";

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
      <section className="surface-paper rounded-[14px] p-6">
        <span className="tide-tag text-[#0B2A3A]">Issue pass</span>
        <h3 className="mt-3 font-display text-[21px] font-semibold text-[var(--fg-heading)]">
          Register a vehicle pass
        </h3>
        <p className="mt-1.5 text-[13px] text-[var(--fg-muted)]">
          Employees may register a motorcycle, car, service truck or boat. The
          plate number becomes a scannable gate credential.
        </p>

        <form className="mt-5 flex flex-col gap-3" onSubmit={submit}>
          <select value={workerId} onChange={(e) => setWorkerId(Number(e.target.value))} className={field}>
            <option value={0}>Select employee…</option>
            {workers.map((w) => (
              <option key={w.id} value={w.id}>
                {w.code} — {w.fullName}
              </option>
            ))}
          </select>
          <input
            value={plate}
            onChange={(e) => setPlate(e.target.value.toUpperCase())}
            placeholder="Plate number (e.g. NCR-4821)"
            className={`${field} font-mono uppercase`}
          />
          <select value={type} onChange={(e) => setType(e.target.value as VehicleView["vehicleType"])} className={field}>
            {Object.entries(TYPE_LABEL).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <input
            value={color}
            onChange={(e) => setColor(e.target.value)}
            placeholder="Color / description (optional)"
            className={field}
          />
          <button
            type="submit"
            disabled={busy}
            className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0B2A3A] text-[13px] font-semibold text-[#F8F5EE] transition hover:bg-[#104254] disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Car className="size-4" />}
            Issue vehicle pass
          </button>
        </form>
      </section>

      <section className="surface-paper rounded-[14px] p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="tide-tag text-[#0B2A3A]">Registry</span>
            <h3 className="mt-3 font-display text-[21px] font-semibold text-[var(--fg-heading)]">
              {vehicles.filter((v) => v.isActive).length} active passes
            </h3>
          </div>
          <Car className="size-5 text-[#1F7A8C]" aria-hidden />
        </div>

        <ul className="mt-4 divide-y divide-[var(--hairline)]">
          {vehicles.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="grid size-10 place-items-center rounded-xl border border-[var(--hairline)] bg-sand-100 font-mono text-[11px] font-bold text-[#0B2A3A]">
                {v.plateNumber.slice(0, 6)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[13px] font-bold tracking-wide text-[var(--fg-heading)]">{v.plateNumber}</p>
                <p className="text-[12px] text-[var(--fg-muted)]">
                  {v.workerName} · {TYPE_LABEL[v.vehicleType]} {v.color ? `· ${v.color}` : ""}
                </p>
                <p className="font-mono text-[10px] text-[var(--fg-muted)]">since {formatDate(v.registeredAt)}</p>
              </div>
              <StatusPill
                className={
                  v.isActive
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                    : "border-rose-300 bg-rose-50 text-rose-700"
                }
              >
                {v.isActive ? "active" : "revoked"}
              </StatusPill>
              <button
                type="button"
                onClick={() => void toggle(v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--hairline)] px-2.5 py-1.5 text-[11.5px] font-semibold text-[var(--fg-muted)] transition hover:text-[var(--fg-heading)]"
              >
                {v.isActive ? <ShieldOff className="size-3.5" /> : <ShieldCheck className="size-3.5" />}
                {v.isActive ? "Revoke" : "Reactivate"}
              </button>
            </li>
          ))}
          {vehicles.length === 0 && (
            <li className="py-8 text-center text-[13px] text-[var(--fg-muted)]">No vehicle passes registered.</li>
          )}
        </ul>
      </section>
    </div>
  );
}
