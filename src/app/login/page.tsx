import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginCard from "@/components/auth/LoginCard";
import { getSession } from "@/lib/auth";
import { homeFor } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to IS SYSTEM — the CREMS employee management and gate pass console.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const session = await getSession();
  // Already signed in: go straight to work instead of showing the form again.
  if (session) redirect(next && /^\/app(\/[\w\-/]*)?$/.test(next) ? next : homeFor(session.role));
  return <LoginCard next={typeof next === "string" ? next : undefined} />;
}
