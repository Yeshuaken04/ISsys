import { BadgeCheck, CreditCard, MapPin } from "lucide-react";
import { avatarStyle, initials } from "@/lib/utils";
import Barcode from "@/components/gate/Barcode";
import type { Worker, Zone } from "@/lib/types";

/**
 * Digital ID badge — ported from CREMS DigitalIDCard and restyled to the
 * IS SYSTEM paper/sand design. Renders a real Code 128 barcode of the
 * worker code that the gate scanner reads.
 */
export default function DigitalIDBadge({
  worker,
  zone,
}: {
  worker: Worker;
  zone?: Zone;
}) {

  return (
    <div className="surface-paper relative w-full max-w-[340px] overflow-hidden rounded-[10px] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11.5px] text-[#0A5C8A] font-medium">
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

      <div className="mx-auto mt-4 w-fit rounded-md border border-[var(--hairline)] bg-white p-1">
        <Barcode value={worker.code} height={56} width={2} />
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--hairline)] pt-3">
        <div>
          <p className="text-[11.5px] text-[var(--fg-muted)] font-medium">
            Employee code
          </p>
          <p className="font-mono text-[14px] font-bold text-[var(--fg-heading)]">
            {worker.code}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11.5px] text-[var(--fg-muted)] font-medium">
            Home zone
          </p>
          <p className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--fg)]">
            <MapPin className="size-3 text-[#0A5C8A]" aria-hidden />
            {zone?.name ?? worker.zoneSlug}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#1E8E5A]/35 bg-[#7DC4E4]/20 px-2 py-1 text-[11.5px] font-semibold text-[#146B43] dark:text-[#B9DDF0]">
          <BadgeCheck className="size-3" aria-hidden /> Verified
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] text-[var(--fg-muted)]">
          <CreditCard className="size-3" aria-hidden />
          {worker.rfidUid ? `RFID ${worker.rfidUid}` : "No RFID card"}
        </span>
      </div>

      <p className="mt-3 text-[12px] text-[var(--fg-muted)]">
        Scan the barcode at the gate. Print it from ID cards &amp; stickers.
      </p>
    </div>
  );
}
