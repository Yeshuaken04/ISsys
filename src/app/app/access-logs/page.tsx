import { Suspense } from "react";
import type { Metadata } from "next";
import AccessLogsPanel from "@/components/workspaces/AccessLogsPanel";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Access logs" };

export default async function Page() {
  const session = await getSession();
  return (
    <Suspense>
      <AccessLogsPanel canDelete={can(session?.role, "logs.delete")} />
    </Suspense>
  );
}
