import type { Metadata } from "next";
import GateConsole from "@/components/gate/GateConsole";
import { getSession } from "@/lib/auth";
import { isDbEnabled } from "@/db";
import { can } from "@/lib/rbac";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Gate console" };

// Sample passes from the demo dataset, offered only when no database is connected.
const DEMO = [
  { label: "AV-1001", value: "IS:AV-1001:Mang Berto" },
  { label: "AV-1003", value: "AV-1003" },
  { label: "NCR-4821", value: "NCR-4821" },
  { label: "Unknown plate", value: "ZZZ-0000" },
];

export default async function Page() {
  const session = await getSession();
  return <GateConsole canOverride={can(session?.role, "gate.override")} demoCredentials={isDbEnabled ? [] : DEMO} />;
}
