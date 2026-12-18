import type { Metadata } from "next";
import HospitalityDashboard from "@/components/workspaces/HospitalityDashboard";
import { getOverview } from "@/lib/data";


export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hospitality Operations",
};

export default async function Page() {
  const overview = await getOverview();
  return <HospitalityDashboard initial={overview} />;
}
