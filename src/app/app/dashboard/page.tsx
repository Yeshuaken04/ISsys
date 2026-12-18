import type { Metadata } from "next";
import Link from "next/link";
import AdminDashboard from "@/components/workspaces/AdminDashboard";
import { getGateStats, getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard" };

export default async function Page() {
  const [overview, gate] = await Promise.all([getOverview(), getGateStats("today")]);
  const tiles = [
    { label: "Inside the resort now", value: gate.insideNow, href: "/app/gates" },
    { label: "Entries today", value: gate.totals.entries, href: "/app/access-logs?mode=entry" },
    { label: "Exits today", value: gate.totals.exits, href: "/app/access-logs?mode=exit" },
    { label: "Refused at the gate", value: gate.totals.denied, href: "/app/access-logs", warn: gate.totals.denied > 0 },
    { label: "Active vehicle passes", value: gate.activeVehicles, href: "/app/vehicles" },
  ];
  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Gate today" className="surface-paper overflow-hidden rounded-[10px]">
        <div className="barrier-stripe h-1.5" aria-hidden />
        <ul className="grid divide-y divide-[var(--hairline)] sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:grid-cols-5">
          {tiles.map((t) => (
            <li key={t.label}>
              <Link href={t.href} className="block px-5 py-4 hover:bg-[var(--surface-muted)]/40">
                <span className="block text-[13px] text-[var(--fg-muted)]">{t.label}</span>
                <span className={`block text-[28px] font-bold tabular-nums ${t.warn ? "text-[#9B2A22]" : "text-[var(--fg-heading)]"}`}>
                  {t.value}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <AdminDashboard initial={overview} />
    </div>
  );
}
