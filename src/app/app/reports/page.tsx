import type { Metadata } from "next";
import ReportsExport from "@/components/workspaces/ReportsExport";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "CSV & PDF Reports" };

export default async function Page() {
  const overview = await getOverview();
  return <ReportsExport initial={overview} />;
}
