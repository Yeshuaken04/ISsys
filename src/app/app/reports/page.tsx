import type { Metadata } from "next";
import ReportsExport from "@/components/workspaces/ReportsExport";
import TipsLedger from "@/components/workspaces/TipsLedger";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "CSV & PDF Reports" };

export default async function Page() {
  const overview = await getOverview();
  return (
    <div className="flex flex-col gap-6">
      <ReportsExport initial={overview} />
      <TipsLedger initial={overview} />
    </div>
  );
}
