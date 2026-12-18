import type { Metadata } from "next";
import SettingsPanel from "@/components/workspaces/SettingsPanel";

export const metadata: Metadata = {
  title: "Settings",
};

export default function Page() {
  return <SettingsPanel />;
}
