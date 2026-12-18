import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { homeFor } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AppIndex() {
  const session = await getSession();
  redirect(session ? homeFor(session.role) : "/login");
}
