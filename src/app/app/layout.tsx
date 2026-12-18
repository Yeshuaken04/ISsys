import type { ReactNode } from "react";
import AppShell from "@/components/app/AppShell";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const overview = await getOverview();
  const pendingApprovals = overview.shifts.filter(
    (shift) => shift.status === "swap_requested" || shift.status === "scheduled",
  ).length;

  return (
    <AppShell
      alertCount={overview.stats.activeBroadcasts}
      onSite={overview.stats.onSite}
      scheduled={overview.stats.scheduled}
      fairnessIndex={overview.fairness.index}
      pendingApprovals={pendingApprovals}
    >
      {children}
    </AppShell>
  );
}
