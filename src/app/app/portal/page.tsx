import type { Metadata } from "next";
import EmployeePortal from "@/components/workspaces/EmployeePortal";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Employee Self-Service Portal" };

export default async function Page() {
  const overview = await getOverview();
  return <EmployeePortal initial={overview} />;
}
