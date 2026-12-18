import type { Metadata } from "next";
import EmployeeManager from "@/components/workspaces/EmployeeManager";
import WorkerImportPanel from "@/components/workspaces/WorkerImportPanel";
import { getSession } from "@/lib/auth";
import { getOverview } from "@/lib/data";
import { zoneSeeds } from "@/lib/seed-data";
import { can } from "@/lib/rbac";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Employees" };

export default async function Page() {
  const [session, overview] = await Promise.all([getSession(), getOverview()]);
  const canManage = can(session?.role, "workers.manage");
  return (
    <div className="flex flex-col gap-6">
      <EmployeeManager
        initialWorkers={overview.workers}
        zones={zoneSeeds.map((z) => ({ slug: z.slug, name: z.name }))}
        canManage={canManage}
      />
      {canManage ? <WorkerImportPanel initial={overview} /> : null}
    </div>
  );
}
