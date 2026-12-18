import type { Metadata } from "next";
import SupervisorApprovals from "@/components/workspaces/SupervisorApprovals";
import { getOverview } from "@/lib/data";


export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Supervisor Portal",
};

export default async function Page() {
  const overview = await getOverview();
  return <SupervisorApprovals initial={overview} />;
}
