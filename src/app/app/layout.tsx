import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldOff } from "lucide-react";
import AppShell from "@/components/app/AppShell";
import { getSession } from "@/lib/auth";
import { getGateStats, getOverview } from "@/lib/data";
import { canOpenPage, homeFor } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const pathname = (await headers()).get("x-is-pathname") ?? "/app";
  const allowed = canOpenPage(session.role, pathname);

  const [overview, gate] = await Promise.all([getOverview(), getGateStats("today")]);
  const pendingApprovals =
    overview.corrections.filter((c) => c.status === "pending").length +
    overview.swaps.filter((s) => s.status === "pending").length;

  return (
    <AppShell
      onSite={overview.stats.onSite}
      scheduled={overview.stats.scheduled}
      insideNow={gate.insideNow}
      pendingApprovals={pendingApprovals}
      userName={session.name}
      userRole={session.role}
      userEmail={session.email}
    >
      {allowed ? (
        children
      ) : (
        <div className="surface-paper mx-auto mt-10 max-w-lg rounded-[10px] p-8 text-center">
          <ShieldOff className="mx-auto size-8 text-[#C8372D]" aria-hidden />
          <h2 className="mt-3 text-[20px] font-bold text-[var(--fg-heading)]">Your role can&apos;t open this page</h2>
          <p className="mt-2 text-[14px] text-[var(--fg-muted)]">
            Ask an administrator for access if you need it.
          </p>
          <Link href={homeFor(session.role)} className="btn btn-primary mt-5">
            Go to my start page
          </Link>
        </div>
      )}
    </AppShell>
  );
}
