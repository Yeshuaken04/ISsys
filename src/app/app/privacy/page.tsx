import type { Metadata } from "next";
import PrivacyWorkspace from "@/components/workspaces/PrivacyWorkspace";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Data Privacy Center" };

export default async function Page() {
  const overview = await getOverview();
  return <PrivacyWorkspace initial={overview} />;
}
