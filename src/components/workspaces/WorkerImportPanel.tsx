"use client";

import { useRef, useState } from "react";
import { FileUp, Loader2, Upload } from "lucide-react";
import { useToast } from "@/components/motion/Toast";
import { useLiveOverview } from "@/lib/use-live";
import type { OverviewPayload } from "@/lib/types";

interface ImportResult {
  ok: boolean;
  message: string;
  imported: number;
  skipped: number;
  rowErrors: { row: number; message: string }[];
  codes: string[];
}

function parseCsv(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const split = (line: string) =>
    line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
  const headers = split(lines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z]/g, ""),
  );
  return lines.slice(1).map((line) => {
    const cells = split(line);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      if (h) row[h] = cells[i] ?? "";
    });
    return row;
  });
}

function normalizeRows(input: unknown): Record<string, unknown>[] {
  if (Array.isArray(input)) return input as Record<string, unknown>[];
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (trimmed.startsWith("[")) return JSON.parse(trimmed);
    return parseCsv(trimmed).map((r) => ({
      fullName: r.name ?? r.fullname,
      role: r.role ?? r.position ?? r.job,
      department: r.department ?? r.dept,
      zoneSlug: r.zone ?? r.zoneslug ?? r.station,
      barangay: r.barangay,
      phone: r.phone ?? r.mobile ?? r.contact,
      hourlyRate: r.hourlyrate ?? r.rate ?? r.wage,
      pin: r.pin,
    }));
  }
  return [];
}

/**
 * Bulk onboarding panel — paste JSON rows or upload a CSV with headers
 * (name, role, zone, phone, rate…). Server re-validates every row.
 */
export default function WorkerImportPanel({ initial }: { initial: OverviewPayload }) {
  const { refresh } = useLiveOverview(initial);
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const submit = async (raw: string) => {
    setBusy(true);
    setResult(null);
    try {
      const rows = normalizeRows(raw);
      if (rows.length === 0) {
        toast.push({ title: "Nothing to import", description: "Paste JSON rows or a CSV with a header row.", tone: "warning" });
        return;
      }
      const res = await fetch("/api/workers/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      const json = (await res.json()) as ImportResult;
      setResult(json);
      toast.push({
        title: json.ok ? "Import complete" : "Import rejected",
        description: json.message,
        tone: json.ok ? "success" : "warning",
      });
      if (json.imported > 0) {
        setText("");
        await refresh();
      }
    } catch {
      toast.push({ title: "Import failed", description: "Could not reach the roster service.", tone: "warning" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="surface-paper rounded-[14px] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1F7A8C]">
            Bulk onboarding · capstone-grade validation
          </p>
          <h3 className="mt-1 font-display text-[19px] font-semibold text-[var(--fg-heading)]">
            Import worker roster
          </h3>
          <p className="mt-1 max-w-[52ch] text-[12.5px] leading-relaxed text-[var(--fg-muted)]">
            Paste a JSON array or upload a CSV (headers:{" "}
            <code className="font-mono text-[11px]">name, role, zone, phone, rate</code>).
            Every row is re-validated server-side; duplicates are skipped.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg)] px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] hover:border-[#1F7A8C]"
        >
          <FileUp className="size-4 text-[#1F7A8C]" /> CSV / JSON file
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,.csv,text/csv,application/json"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const content = await file.text();
            setText(content);
            void submit(content);
            e.target.value = "";
          }}
        />
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        spellCheck={false}
        placeholder={'[{"fullName":"Juan Dela Cruz","role":"Pool Attendant","zoneSlug":"pool","phone":"0917…","hourlyRate":82.5}]'}
        className="mt-4 w-full rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)] p-3 font-mono text-[12px] leading-relaxed text-[var(--fg)] outline-none focus:border-[#1F7A8C]"
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void submit(text)}
          disabled={busy || !text.trim()}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0B2A3A] px-5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F8F5EE] disabled:opacity-50"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
          {busy ? "Validating…" : "Import rows"}
        </button>
        {result ? (
          <p className="font-mono text-[11px] text-[var(--fg-muted)]">
            {result.imported} imported · {result.skipped} skipped
            {result.codes.length > 0 && ` · ${result.codes[0]}…${result.codes[result.codes.length - 1]}`}
          </p>
        ) : null}
      </div>

      {result && result.rowErrors.length > 0 ? (
        <ul className="mt-3 max-h-40 space-y-1 overflow-auto rounded-[10px] border border-[#C73E20]/25 bg-[#C73E20]/5 p-3">
          {result.rowErrors.slice(0, 20).map((err) => (
            <li key={err.row} className="font-mono text-[11px] text-[#C73E20]">
              Row {err.row}: {err.message}
            </li>
          ))}
          {result.rowErrors.length > 20 ? (
            <li className="font-mono text-[11px] text-[var(--fg-muted)]">
              …and {result.rowErrors.length - 20} more
            </li>
          ) : null}
        </ul>
      ) : null}
    </section>
  );
}
