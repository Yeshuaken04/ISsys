import type { Metadata } from "next";
import AssignmentsKanban from "@/components/workspaces/AssignmentsKanban";
import TaskCreator from "@/components/workspaces/TaskCreator";
import { getOverview } from "@/lib/data";
import { getSession } from "@/lib/auth";
import { zoneSeeds } from "@/lib/seed-data";
import { can } from "@/lib/rbac";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Work assignments" };

export default async function Page() {
  const [overview, session] = await Promise.all([getOverview(), getSession()]);
  const workers = overview.workers
    .filter((w) => w.status !== "suspended")
    .map((w) => ({ id: w.id, name: w.fullName, code: w.code, zoneSlug: w.zoneSlug }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="flex flex-col gap-5">
      {can(session?.role, "workforce.manage") ? (
        <TaskCreator workers={workers} zones={zoneSeeds.map((z) => ({ slug: z.slug, name: z.name }))} />
      ) : null}
      <AssignmentsKanban initial={overview} />
    </div>
  );
}
