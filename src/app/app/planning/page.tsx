import type { Metadata } from "next";
import { PlanningWorkspace } from "@/components/workspaces/PlanningRecruitment";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Workforce Planning" };

export default async function Page() {
  const overview = await getOverview();
  return <PlanningWorkspace initial={overview} />;
}
