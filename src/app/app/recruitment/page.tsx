import type { Metadata } from "next";
import { RecruitmentWorkspace } from "@/components/workspaces/PlanningRecruitment";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Recruitment Pipeline" };

export default async function Page() {
  const overview = await getOverview();
  return <RecruitmentWorkspace initial={overview} />;
}
