import type { Metadata } from "next";
import BillingPanel from "@/components/workspaces/BillingPanel";
import { getOverview } from "@/lib/data";


export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cooperative Billing",
};

export default async function Page() {
  const overview = await getOverview();
  return <BillingPanel initial={overview} />;
}
