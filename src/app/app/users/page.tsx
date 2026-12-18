import type { Metadata } from "next";
import UserManagement from "@/components/workspaces/UserManagement";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "User Management",
};

export default function Page() {
  return <UserManagement />;
}
