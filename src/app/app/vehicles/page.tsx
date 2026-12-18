import type { Metadata } from "next";
import VehiclePasses from "@/components/workspaces/VehiclePasses";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vehicle Passes",
};

export default function Page() {
  return <VehiclePasses />;
}
