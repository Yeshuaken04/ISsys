import type { Metadata } from "next";
import WorkerApp from "@/components/worker/WorkerApp";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Worker PWA",
  description:
    "Offline-first attendance for coastal resort workers: swipe to clock in with GPS geofence verification and storm-tide alerts.",
};

export default async function WorkerPage() {
  const overview = await getOverview();
  return <WorkerApp initial={overview} />;
}
