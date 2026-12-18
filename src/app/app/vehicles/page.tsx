import type { Metadata } from "next";
import VehiclePasses from "@/components/workspaces/VehiclePasses";
import { getSession } from "@/lib/auth";
import { getOverview } from "@/lib/data";
import { can } from "@/lib/rbac";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Vehicle passes" };

export default async function Page() {
  const [session, overview] = await Promise.all([getSession(), getOverview()]);
  const owners = overview.workers
    .filter((w) => w.status !== "suspended")
    .map((w) => ({ id: w.id, name: w.fullName, code: w.code }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return <VehiclePasses owners={owners} canManage={can(session?.role, "vehicles.manage")} />;
}
