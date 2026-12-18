import type { Metadata } from "next";
import BroadcastInbox from "@/components/workspaces/BroadcastInbox";
import { getOverview } from "@/lib/data";


export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Broadcast Inbox",
};

export default async function Page() {
  const overview = await getOverview();
  return <BroadcastInbox initial={overview} />;
}
