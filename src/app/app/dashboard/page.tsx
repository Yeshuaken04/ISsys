import type { Metadata } from "next";
import AdminDashboard from "@/components/workspaces/AdminDashboard";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Operations Dashboard" };

export default async function Page() {
  const overview = await getOverview();
  return <AdminDashboard initial={overview} />;
}
