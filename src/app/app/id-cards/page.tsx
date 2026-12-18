import type { Metadata } from "next";
import IdCardPrinter from "@/components/workspaces/IdCardPrinter";
import { getOverview, listVehicles } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ID cards & stickers" };

export default async function Page() {
  const [overview, vehicles] = await Promise.all([getOverview(), listVehicles()]);
  return (
    <IdCardPrinter
      workers={overview.workers
        .filter((w) => w.status !== "suspended")
        .map((w) => ({ id: w.id, code: w.code, fullName: w.fullName, role: w.role, department: w.department, avatarHue: w.avatarHue }))}
      vehicles={vehicles
        .filter((v) => v.isActive)
        .map((v) => ({ id: v.id, plateNumber: v.plateNumber, vehicleType: v.vehicleType, workerName: v.workerName, workerCode: v.workerCode }))}
    />
  );
}
