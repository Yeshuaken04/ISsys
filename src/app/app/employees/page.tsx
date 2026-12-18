import type { Metadata } from "next";
import StaffDirectory from "@/components/workspaces/StaffDirectory";
import WorkerImportPanel from "@/components/workspaces/WorkerImportPanel";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Employee 201 Directory" };

export default async function Page() {
  const overview = await getOverview();
  return (
    <div className="flex flex-col gap-6">
      <StaffDirectory initial={overview} />
      <WorkerImportPanel initial={overview} />
    </div>
  );
}
