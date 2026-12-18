import type { Metadata } from "next";
import ShiftBuilderKanban from "@/components/workspaces/ShiftBuilderKanban";
import ShiftCreator from "@/components/workspaces/ShiftCreator";
import { getOverview } from "@/lib/data";
import { getSession } from "@/lib/auth";
import { zoneSeeds } from "@/lib/seed-data";
import { can } from "@/lib/rbac";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Schedules" };

export default async function Page() {
  const [overview, session] = await Promise.all([getOverview(), getSession()]);
  const workers = overview.workers
    .filter((w) => w.status !== "suspended")
    .map((w) => ({ id: w.id, name: w.fullName, code: w.code, zoneSlug: w.zoneSlug }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="flex flex-col gap-5">
      {can(session?.role, "workforce.manage") ? (
        <ShiftCreator workers={workers} zones={zoneSeeds.map((z) => ({ slug: z.slug, name: z.name }))} />
      ) : null}
      <ShiftBuilderKanban initial={overview} />
    </div>
  );
}
