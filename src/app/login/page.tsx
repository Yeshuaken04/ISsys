import type { Metadata } from "next";
import LoginCard from "@/components/auth/LoginCard";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Multi-factor IS SYSTEM access: QR badge scan, digital ID PIN, RFID tap or email for supervisors and People Ops.",
};

export default function LoginPage() {
  return <LoginCard />;
}
