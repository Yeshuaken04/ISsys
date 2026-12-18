import type { Metadata } from "next";
import { redirect } from "next/navigation";
import EmployeePortal from "@/components/workspaces/EmployeePortal";
import { getSession } from "@/lib/auth";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Employee Self-Service Portal" };

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login?next=/app/portal");
  const overview = await getOverview();
  return <EmployeePortal initial={overview} workerId={session.employeeId} />;
}
