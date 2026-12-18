import type { Metadata } from "next";
import PerformanceWorkspace from "@/components/workspaces/PerformanceWorkspace";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Performance Evaluations" };

export default async function Page() {
  const overview = await getOverview();
  return <PerformanceWorkspace initial={overview} />;
}
