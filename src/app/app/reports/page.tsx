import type { Metadata } from "next";
import ReportsExport from "@/components/workspaces/ReportsExport";
import GateReport from "@/components/workspaces/GateReport";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reports" };

export default async function Page() {
  const overview = await getOverview();
  return (
    <div className="flex flex-col gap-6">
      <GateReport />
      <ReportsExport initial={overview} />
    </div>
  );
}
