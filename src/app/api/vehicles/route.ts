import { NextResponse } from "next/server";
import { createVehicle, listVehicles, type VehicleRow } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requirePermission("vehicles.view");
  if (!guard.ok) return guard.response;
  const vehicles = await listVehicles();
  return NextResponse.json({ vehicles });
}

export async function POST(request: Request) {
  const guard = await requirePermission("vehicles.manage");
  if (!guard.ok) return guard.response;
  let body: {
    workerId?: number;
    plateNumber?: string;
    vehicleType?: VehicleRow["vehicleType"];
    color?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
  if (typeof body.workerId !== "number" || !body.plateNumber || !body.vehicleType) {
    return NextResponse.json(
      { ok: false, message: "Choose the owner, enter the plate and pick a vehicle type." },
      { status: 422 },
    );
  }
  const result = await createVehicle({
    workerId: body.workerId,
    plateNumber: String(body.plateNumber),
    vehicleType: body.vehicleType,
    color: String(body.color ?? ""),
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
