import type { Metadata } from "next";
import AccessLogsPanel from "@/components/workspaces/AccessLogsPanel";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Access Logs",
};

export default function Page() {
  return <AccessLogsPanel />;
}
