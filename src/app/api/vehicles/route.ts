import { NextResponse } from "next/server";
import { createVehicle, listVehicles } from "@/lib/data";
import type { VehicleRow } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const vehicles = await listVehicles();
  return NextResponse.json({ vehicles });
}

export async function POST(request: Request) {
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
      { ok: false, message: "workerId, plateNumber and vehicleType are required." },
      { status: 422 },
    );
  }
  const result = await createVehicle({
    workerId: body.workerId,
    plateNumber: body.plateNumber,
    vehicleType: body.vehicleType,
    color: body.color ?? "",
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
