import type { Metadata } from "next";
import ShiftBuilderKanban from "@/components/workspaces/ShiftBuilderKanban";
import { getOverview } from "@/lib/data";


export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shift Builder",
};

export default async function Page() {
  const overview = await getOverview();
  return <ShiftBuilderKanban initial={overview} />;
}
