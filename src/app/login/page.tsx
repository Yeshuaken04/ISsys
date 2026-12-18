import type { Metadata } from "next";
import LoginCard from "@/components/auth/LoginCard";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to IS SYSTEM (CREMS) — Coastal Resort Employee Management & Monitoring System — with your authorized email and password.",
};

export default function LoginPage() {
  return <LoginCard />;
}
