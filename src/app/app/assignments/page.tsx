import type { Metadata } from "next";
import AssignmentsKanban from "@/components/workspaces/AssignmentsKanban";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Zone Assignments Kanban" };

export default async function Page() {
  const overview = await getOverview();
  return <AssignmentsKanban initial={overview} />;
}
