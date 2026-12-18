import type { Metadata } from "next";
import AuditLog from "@/components/workspaces/AuditLog";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Audit log" };

export default function Page() {
  return <AuditLog />;
}
