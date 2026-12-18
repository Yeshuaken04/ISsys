"use client";

import { useMemo, useState } from "react";
import { Printer, Search } from "lucide-react";
import Barcode from "@/components/gate/Barcode";
import { DEPARTMENTS } from "@/lib/seed-data";
import { avatarStyle, cn, initials } from "@/lib/utils";

interface CardWorker {
  id: number;
  code: string;
  fullName: string;
  role: string;
  department: string;
  avatarHue: number;
}
interface CardVehicle {
  id: number;
  plateNumber: string;
  vehicleType: string;
  workerName: string;
  workerCode: string;
}

type Tab = "cards" | "vehicles" | "custom";

/** CR80 ID card, 85.6 × 54 mm — fits standard badge holders and RFID sleeves. */
function IdCard({ w }: { w: CardWorker }) {
  return (
    <div className="id-card flex overflow-hidden rounded-[3mm] border border-[#C3CCD4] bg-white text-[#14212B]" style={{ width: "85.6mm", height: "54mm" }}>
      <div className="flex w-[22mm] flex-col items-center justify-between bg-[#14212B] py-[3mm] text-white">
        <span className="grid size-[9mm] place-items-center rounded-[1.5mm] bg-[#F0B323] text-[3.4mm] font-black text-[#14212B]">IS</span>
        <span className="grid size-[14mm] place-items-center rounded-full text-[4.4mm] font-bold text-white" style={avatarStyle(w.avatarHue)}>
          {initials(w.fullName)}
        </span>
        <span className="text-center text-[2.2mm] leading-tight text-[#C5CED6]">AVEN<br />Baybayin Cove</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col px-[3mm] py-[2.5mm]">
        <div className="barrier-stripe h-[1.2mm] w-full rounded-full" aria-hidden />
        <p className="mt-[1.8mm] text-[2.4mm] font-semibold text-[#56616C]">Staff gate pass</p>
        <p className="truncate text-[4.2mm] font-bold leading-tight">{w.fullName}</p>
        <p className="truncate text-[2.8mm] text-[#3E4A56]">{w.role} · {w.department}</p>
        <div className="mt-auto -mx-[1mm]">
          <Barcode value={w.code} height={34} width={1.5} fontSize={11} className="h-[15mm] w-full" />
        </div>
      </div>
    </div>
  );
}

function VehicleSticker({ v }: { v: CardVehicle }) {
  return (
    <div className="id-card flex flex-col overflow-hidden rounded-[3mm] border-2 border-[#14212B] bg-white text-[#14212B]" style={{ width: "85.6mm", height: "54mm" }}>
      <div className="barrier-stripe h-[3mm]" aria-hidden />
      <div className="flex flex-1 flex-col items-center justify-center px-[3mm]">
        <p className="text-[2.6mm] font-semibold text-[#56616C]">AVEN Baybayin Cove · staff vehicle</p>
        <p className="plate text-[7mm] leading-tight">{v.plateNumber}</p>
        <Barcode value={v.plateNumber} height={30} width={1.6} showValue={false} className="h-[12mm]" />
        <p className="text-[2.6mm]">{v.workerName} · <span className="font-mono">{v.workerCode}</span></p>
      </div>
    </div>
  );
}

export default function IdCardPrinter({ workers, vehicles }: { workers: CardWorker[]; vehicles: CardVehicle[] }) {
  const [tab, setTab] = useState<Tab>("cards");
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("all");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [selectedV, setSelectedV] = useState<Set<number>>(new Set());
  const [custom, setCustom] = useState("AV-1001");
  const [customCopies, setCustomCopies] = useState(8);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workers.filter(
      (w) => (dept === "all" || w.department === dept) && (!q || `${w.fullName} ${w.code} ${w.role}`.toLowerCase().includes(q)),
    );
  }, [workers, query, dept]);

  const toggle = (set: Set<number>, id: number) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  };

  const printCards = tab === "cards" ? workers.filter((w) => selected.has(w.id)) : [];
  const printVehicles = tab === "vehicles" ? vehicles.filter((v) => selectedV.has(v.id)) : [];
  const printCount = tab === "cards" ? printCards.length : tab === "vehicles" ? printVehicles.length : custom.trim() ? customCopies : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] p-0.5" role="tablist">
          {([
            ["cards", "Employee ID cards"],
            ["vehicles", "Vehicle stickers"],
            ["custom", "Single barcode"],
          ] as [Tab, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn("rounded-[5px] px-4 py-2 text-[13.5px] font-semibold", tab === id ? "bg-[#14212B] text-white" : "text-[var(--fg-muted)]")}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => window.print()} disabled={printCount === 0} className="btn btn-primary">
          <Printer className="size-4" aria-hidden /> Print {printCount > 0 ? printCount : ""} on A4
        </button>
      </div>
      <p className="text-[13px] text-[var(--fg-muted)] print:hidden">
        Cards print at 85.6 × 54 mm (standard ID size), 8 per A4 sheet. In the print dialog choose A4, scale 100%, and turn off headers and footers. Choose “Save as PDF” to keep a file.
      </p>

      {tab === "cards" ? (
        <section className="surface-paper rounded-[10px] print:hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--hairline)] p-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--fg-muted)]" aria-hidden />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, code or position" className="field h-10 pl-9" aria-label="Search employees" />
            </div>
            <select value={dept} onChange={(e) => setDept(e.target.value)} className="field h-10 w-auto" aria-label="Department">
              <option value="all">All departments</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <button type="button" className="btn btn-ghost h-10" onClick={() => setSelected(new Set([...selected, ...list.map((w) => w.id)]))}>
              Select {list.length} shown
            </button>
            <button type="button" className="btn btn-ghost h-10" onClick={() => setSelected(new Set())} disabled={selected.size === 0}>
              Clear
            </button>
          </div>
          <ul className="grid max-h-[300px] gap-px overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
            {list.map((w) => (
              <li key={w.id}>
                <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-[var(--surface-muted)]/50">
                  <input type="checkbox" checked={selected.has(w.id)} onChange={() => setSelected((s) => toggle(s, w.id))} className="size-4 accent-[#0A5C8A]" />
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold">{w.fullName}</span>
                    <span className="block text-[12px] text-[var(--fg-muted)]"><span className="font-mono">{w.code}</span> · {w.department}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab === "vehicles" ? (
        <section className="surface-paper rounded-[10px] print:hidden">
          <div className="flex items-center gap-2 border-b border-[var(--hairline)] p-3">
            <button type="button" className="btn btn-ghost h-10" onClick={() => setSelectedV(new Set(vehicles.map((v) => v.id)))}>Select all</button>
            <button type="button" className="btn btn-ghost h-10" onClick={() => setSelectedV(new Set())} disabled={selectedV.size === 0}>Clear</button>
          </div>
          <ul className="grid gap-px sm:grid-cols-2 lg:grid-cols-3">
            {vehicles.length === 0 ? <li className="p-6 text-[14px] text-[var(--fg-muted)]">No active vehicle passes. Issue one in Vehicle passes.</li> : null}
            {vehicles.map((v) => (
              <li key={v.id}>
                <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-[var(--surface-muted)]/50">
                  <input type="checkbox" checked={selectedV.has(v.id)} onChange={() => setSelectedV((s) => toggle(s, v.id))} className="size-4 accent-[#0A5C8A]" />
                  <span>
                    <span className="plate block text-[14px]">{v.plateNumber}</span>
                    <span className="block text-[12px] text-[var(--fg-muted)]">{v.workerName}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab === "custom" ? (
        <section className="surface-paper grid gap-5 rounded-[10px] p-5 sm:grid-cols-[minmax(0,1fr)_auto] print:hidden">
          <div className="space-y-3">
            <label className="block text-[14px] font-semibold">
              Value to encode
              <input value={custom} onChange={(e) => setCustom(e.target.value.slice(0, 40))} className="field mt-1.5 font-mono" data-scanner-ignore />
              <span className="mt-1 block text-[12.5px] font-normal text-[var(--fg-muted)]">An employee code (AV-1001), RFID UID or plate number.</span>
            </label>
            <label className="block text-[14px] font-semibold">
              Copies
              <input type="number" min={1} max={40} value={customCopies} onChange={(e) => setCustomCopies(Math.min(40, Math.max(1, Number(e.target.value) || 1)))} className="field mt-1.5 w-28" />
            </label>
          </div>
          <div className="rounded-md border border-[var(--hairline)] bg-white p-3">
            {custom.trim() ? <Barcode value={custom.trim()} height={70} width={2} /> : <p className="text-[13px] text-[#56616C]">Enter a value</p>}
          </div>
        </section>
      ) : null}

      {/* Preview on screen + the only thing that prints */}
      <section className="print-area">
        <h2 className="mb-3 text-[15px] font-bold text-[var(--fg-heading)] print:hidden">Print preview</h2>
        {printCount === 0 ? (
          <p className="text-[14px] text-[var(--fg-muted)] print:hidden">Select what to print above.</p>
        ) : (
          <div className="print-sheet flex flex-wrap gap-[4mm]">
            {printCards.map((w) => <IdCard key={w.id} w={w} />)}
            {printVehicles.map((v) => <VehicleSticker key={v.id} v={v} />)}
            {tab === "custom" && custom.trim()
              ? Array.from({ length: customCopies }).map((_, i) => (
                  <div key={i} className="id-card grid place-items-center rounded-[2mm] border border-dashed border-[#AEB8C2] bg-white" style={{ width: "85.6mm", height: "30mm" }}>
                    <Barcode value={custom.trim()} height={50} width={1.8} />
                  </div>
                ))
              : null}
          </div>
        )}
      </section>
    </div>
  );
}
