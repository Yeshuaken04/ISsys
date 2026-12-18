import type { Metadata } from "next";
import StaffDirectory from "@/components/workspaces/StaffDirectory";
import { getOverview } from "@/lib/data";


export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Staff Directory",
};

export default async function Page() {
  const overview = await getOverview();
  return <StaffDirectory initial={overview} />;
}
