import type { Metadata } from "next";
import SettingsPanel from "@/components/workspaces/SettingsPanel";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Settings" };

export default async function Page() {
  const session = await getSession();
  return (
    <SettingsPanel
      canScan={can(session?.role, "gate.scan")}
      canEditPolicy={can(session?.role, "settings.system")}
      canReset={can(session?.role, "demo.reset")}
    />
  );
}
