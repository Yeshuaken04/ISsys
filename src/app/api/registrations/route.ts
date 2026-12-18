import { NextResponse } from "next/server";
import {
  getOverview,
  reviewRegistration,
  submitRegistration,
} from "@/lib/data";
import type { Department } from "@/lib/types";

export const dynamic = "force-dynamic";

const DEPARTMENTS: Department[] = [
  "Lifeguard",
  "Front Desk",
  "Housekeeping",
  "Boatman",
  "Kitchen",
  "Waiter",
  "Maintenance",
  "Tour Guide",
];

export async function GET() {
  const overview = await getOverview();
  return NextResponse.json({ registrations: overview.registrations });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
  const department = DEPARTMENTS.includes(body.department as Department)
    ? (body.department as Department)
    : "Front Desk";
  const result = await submitRegistration({
    token: String(body.token ?? ""),
    fullName: String(body.fullName ?? ""),
    phone: String(body.phone ?? ""),
    email: String(body.email ?? ""),
    role: String(body.role ?? ""),
    department,
    zoneSlug: String(body.zoneSlug ?? "gate"),
    barangay: String(body.barangay ?? ""),
    emergencyContact: String(body.emergencyContact ?? ""),
    certifications: Array.isArray(body.certifications)
      ? body.certifications.map(String)
      : [],
    photoConsent: body.photoConsent === true,
    dataConsent: body.dataConsent === true,
    sensitiveConsent: body.sensitiveConsent === true,
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}

export async function PATCH(request: Request) {
  let body: { id?: number; decision?: string; note?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
  if (
    typeof body.id !== "number" ||
    !["approve", "changes", "reject"].includes(body.decision ?? "")
  ) {
    return NextResponse.json(
      { ok: false, message: "A registration id and decision are required." },
      { status: 422 },
    );
  }
  const result = await reviewRegistration(
    body.id,
    body.decision as "approve" | "changes" | "reject",
    body.note ?? "",
  );
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
