import { NextResponse } from "next/server";
import { setVehicleActive } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const vehicleId = Number(id);
  if (!Number.isInteger(vehicleId)) {
    return NextResponse.json({ ok: false, message: "Invalid id." }, { status: 400 });
  }
  let body: { isActive?: boolean };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
  if (typeof body.isActive !== "boolean") {
    return NextResponse.json({ ok: false, message: "isActive is required." }, { status: 422 });
  }
  const result = await setVehicleActive(vehicleId, body.isActive);
  return NextResponse.json(result, { status: result.ok ? 200 : 404 });
}
