"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowDownToLine, ArrowUpFromLine, Ban, Clock3, WifiOff, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useOptionalScanner, type ScanOutcome } from "./ScannerProvider";

export const REASON_TEXT: Record<string, string> = {
  ALLOWED: "Allowed",
  UNKNOWN_CREDENTIAL: "Not registered",
  SUSPENDED: "Pass suspended",
  VEHICLE_REVOKED: "Vehicle pass revoked",
  VEHICLE_WITHOUT_STAFF: "Vehicle has no active owner",
  ON_LEAVE: "On leave",
  NO_SHIFT_TODAY: "No shift today",
  DUPLICATE_SCAN_COOLDOWN: "Duplicate scan",
  AUTO_TOGGLE_TOO_SOON: "Scanned moments ago",
  EMPTY_CREDENTIAL: "Empty scan",
  NETWORK: "Offline",
  MALFORMED: "Bad request",
  VALIDATION_ERROR: "Bad request",
};

export function reasonText(reason: string): string {
  return REASON_TEXT[reason] ?? reason.replace(/_/g, " ").toLowerCase();
}

export function verdictTone(o: Pick<ScanOutcome, "allowed" | "result">) {
  if (o.allowed) return "allow" as const;
  if (o.result === "duplicate") return "hold" as const;
  return "deny" as const;
}

const TONE = {
  allow: { bar: "bg-[#1E8E5A]", text: "text-[#146B43]", soft: "bg-[#1E8E5A]/10" },
  deny: { bar: "bg-[#C8372D]", text: "text-[#9B2A22]", soft: "bg-[#C8372D]/10" },
  hold: { bar: "bg-[#F0B323]", text: "text-[#7A5200]", soft: "bg-[#F0B323]/15" },
};

export function PlateBadge({ plate, className }: { plate: string; className?: string }) {
  return (
    <span
      className={cn(
        "plate inline-flex items-center whitespace-nowrap rounded-[4px] border-2 border-[#14212B] bg-white px-2 py-0.5 text-[13px] text-[#14212B]",
        className,
      )}
    >
      {plate}
    </span>
  );
}

/** Headline for a verdict: "Entry granted", "Exit refused", "Duplicate scan". */
export function verdictTitle(o: ScanOutcome): string {
  if (o.result === "error") return o.reason === "NETWORK" ? "Offline" : "Scan failed";
  if (o.result === "duplicate") return reasonText(o.reason);
  const dir = o.direction === "exit" ? "Exit" : "Entry";
  return o.allowed ? `${dir} granted` : `${dir} refused`;
}

export function VerdictIcon({ o, className }: { o: ScanOutcome; className?: string }) {
  if (o.result === "error") return <WifiOff className={className} aria-hidden />;
  if (o.result === "duplicate") return <Clock3 className={className} aria-hidden />;
  if (!o.allowed) return <Ban className={className} aria-hidden />;
  return o.direction === "exit" ? (
    <ArrowUpFromLine className={className} aria-hidden />
  ) : (
    <ArrowDownToLine className={className} aria-hidden />
  );
}

/**
 * Floating verdict for scans made by the global scanner on any page other
 * than the gate console (which shows its own full-size verdict).
 */
export default function GlobalScanToast() {
  const scanner = useOptionalScanner();
  const pathname = usePathname();
  const last = scanner?.last ?? null;
  const [hover, setHover] = useState(false);

  useEffect(() => {
    if (!last || hover || !scanner) return;
    const t = window.setTimeout(() => scanner.dismiss(), 6000);
    return () => window.clearTimeout(t);
  }, [last, hover, scanner]);

  if (!scanner || !last || pathname?.startsWith("/app/gates")) return null;
  const tone = TONE[last.result === "error" ? "deny" : verdictTone(last)];

  return (
    <div
      role="status"
      aria-live="assertive"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="fixed bottom-4 right-4 z-[170] w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--surface)] shadow-tide-lg"
    >
      <div className="flex">
        <div className={cn("w-2 shrink-0", tone.bar)} aria-hidden />
        <div className="min-w-0 flex-1 p-4">
          <div className="flex items-start gap-3">
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", tone.soft, tone.text)}>
              <VerdictIcon o={last} className="size-[18px]" />
            </span>
            <div className="min-w-0 flex-1">
              <p className={cn("text-[13px] font-bold", tone.text)}>
                {verdictTitle(last)}
                {last.gateCode ? <span className="font-medium text-[var(--fg-muted)]"> at {last.gateCode}</span> : null}
              </p>
              <p className="truncate text-[16px] font-bold text-[var(--fg-heading)]">
                {last.worker?.fullName ?? last.credential}
              </p>
              {last.worker ? (
                <p className="text-[12.5px] text-[var(--fg-muted)]">
                  <span className="font-mono">{last.worker.code}</span> · {last.worker.role}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={scanner.dismiss}
              className="grid size-7 place-items-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface-muted)]"
              aria-label="Dismiss scan result"
            >
              <X className="size-4" />
            </button>
          </div>
          {last.vehicle ? <PlateBadge plate={last.vehicle.plateNumber} className="mt-3" /> : null}
          <p className="mt-2 text-[13px] leading-snug text-[var(--fg)]">{last.message}</p>
        </div>
      </div>
    </div>
  );
}
