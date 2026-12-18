import type { Metadata } from "next";
import GateConsole from "@/components/workspaces/GateConsole";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gate Scanner",
};

export default function Page() {
  return <GateConsole />;
}
