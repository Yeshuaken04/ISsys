import type { Metadata } from "next";
import AssistantWorkspace from "@/components/workspaces/AssistantWorkspace";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "IS SYSTEM Assistant" };

export default async function Page() {
  const overview = await getOverview();
  return <AssistantWorkspace initial={overview} />;
}
