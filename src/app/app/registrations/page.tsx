import type { Metadata } from "next";
import RegistrationsWorkspace from "@/components/workspaces/RegistrationsWorkspace";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Registration Approvals" };

export default async function Page() {
  const overview = await getOverview();
  return <RegistrationsWorkspace initial={overview} />;
}
