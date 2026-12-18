import { NextResponse } from "next/server";
import { deleteVehicle, updateVehicle, type VehicleRow } from "@/lib/data";
import { requirePermission } from "@/lib/guard";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Ctx) {
  const guard = await requirePermission("vehicles.manage");
  if (!guard.ok) return guard.response;
  const vehicleId = Number((await params).id);
  if (!Number.isInteger(vehicleId)) {
    return NextResponse.json({ ok: false, message: "Invalid id." }, { status: 400 });
  }
  let body: { isActive?: boolean; color?: string; vehicleType?: VehicleRow["vehicleType"]; workerId?: number };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
  const result = await updateVehicle(vehicleId, {
    isActive: typeof body.isActive === "boolean" ? body.isActive : undefined,
    color: typeof body.color === "string" ? body.color : undefined,
    vehicleType: body.vehicleType,
    workerId: typeof body.workerId === "number" ? body.workerId : undefined,
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const guard = await requirePermission("vehicles.manage");
  if (!guard.ok) return guard.response;
  const vehicleId = Number((await params).id);
  if (!Number.isInteger(vehicleId)) {
    return NextResponse.json({ ok: false, message: "Invalid id." }, { status: 400 });
  }
  const result = await deleteVehicle(vehicleId);
  return NextResponse.json(result, { status: result.ok ? 200 : 404 });
}
