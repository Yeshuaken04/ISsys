import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import AppShell from "@/components/app/AppShell";
import { getSession } from "@/lib/auth";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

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
      userName={session.name}
      userRole={session.role}
    >
      {children}
    </AppShell>
  );
}
