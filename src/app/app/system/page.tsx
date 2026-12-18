import type { Metadata } from "next";
import SystemMonitor from "@/components/workspaces/SystemMonitor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "System monitor" };

export default function Page() {
  return <SystemMonitor />;
}
