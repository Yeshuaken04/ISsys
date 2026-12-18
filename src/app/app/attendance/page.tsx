import type { Metadata } from "next";
import LiveAttendanceWorkspace from "@/components/workspaces/LiveAttendanceWorkspace";
import { getOverview } from "@/lib/data";


export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live Attendance",
};

export default async function Page() {
  const overview = await getOverview();
  return <LiveAttendanceWorkspace initial={overview} />;
}
