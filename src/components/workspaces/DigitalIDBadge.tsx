import { BadgeCheck, CreditCard, MapPin } from "lucide-react";
import { avatarStyle, initials, seededQr } from "@/lib/utils";
import type { Worker, Zone } from "@/lib/types";

/**
 * Digital ID badge — ported from CREMS DigitalIDCard and restyled to the
 * IS SYSTEM paper/sand design. Renders the worker's QR credential payload
 * (`IS:AV-####:NAME`) that the scanner pipeline parses at the gate.
 */
export default function DigitalIDBadge({
  worker,
  zone,
}: {
  worker: Worker;
  zone?: Zone;
}) {
  const qr = seededQr(`IS:${worker.code}:${worker.fullName}`, 25);
  const payload = `IS:${worker.code}:${worker.fullName}`;

  return (
    <div className="surface-paper relative w-full max-w-[340px] overflow-hidden rounded-[14px] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#1F7A8C]">
            IS SYSTEM Digital ID
          </p>
          <p className="mt-1.5 font-display text-[19px] font-bold tracking-tight text-[var(--fg-heading)]">
            {worker.fullName}
          </p>
          <p className="mt-0.5 text-[12px] text-[var(--fg-muted)]">
            {worker.role} · {worker.department}
          </p>
        </div>
        <span
          className="grid size-12 shrink-0 place-items-center rounded-[8px] font-display text-[14px] font-bold"
          style={avatarStyle(worker.avatarHue)}
        >
          {initials(worker.fullName)}
        </span>
      </div>

      <div className="relative mx-auto mt-4 grid w-fit place-items-center rounded-[10px] border border-[var(--hairline-strong)] bg-[#0B2A3A] p-3">
        <svg viewBox="0 0 100 100" className="size-[148px]" role="img" aria-label={`QR badge for ${worker.code}`}>
          {qr.map((row, y) =>
            row.map((on, x) =>
              on ? (
                <rect
                  key={`${x}-${y}`}
                  x={x * 4 + 2}
                  y={y * 4 + 2}
                  width="4"
                  height="4"
                  fill="#8FF3DE"
                />
              ) : null,
            ),
          )}
        </svg>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--hairline)] pt-3">
        <div>
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
            Employee code
          </p>
          <p className="font-mono text-[14px] font-bold text-[var(--fg-heading)]">
            {worker.code}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
            Home zone
          </p>
          <p className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--fg)]">
            <MapPin className="size-3 text-[#1F7A8C]" aria-hidden />
            {zone?.name ?? worker.zoneSlug}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#2A7A68]/35 bg-[#7FC8B5]/20 px-2 py-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-[#14473A] dark:text-[#B2E2D5]">
          <BadgeCheck className="size-3" aria-hidden /> Verified
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] text-[var(--fg-muted)]">
          <CreditCard className="size-3" aria-hidden />
          PIN {worker.pin.replace(/\d/g, "•")}
        </span>
      </div>

      <p className="mt-3 break-all font-mono text-[9px] text-[var(--fg-muted)]">
        payload: {payload}
      </p>
    </div>
  );
}
