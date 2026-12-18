import { NextResponse } from "next/server";
import {
  createDsrRequest,
  getOverview,
  updateDsrStatus,
  withdrawConsent,
} from "@/lib/data";
import type { DataSubjectRequest } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const overview = await getOverview();
  return NextResponse.json({ privacy: overview.privacy });
}

export async function POST(request: Request) {
  let body: {
    action?: string;
    consentId?: number;
    workerId?: number;
    kind?: string;
    detail?: string;
    id?: number;
    status?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }

  if (body.action === "withdraw_consent") {
    if (typeof body.consentId !== "number") {
      return NextResponse.json({ ok: false, message: "consentId required." }, { status: 422 });
    }
    const result = await withdrawConsent(body.consentId);
    return NextResponse.json(result, { status: result.ok ? 200 : 422 });
  }

  if (body.action === "create_dsr") {
    const kinds: DataSubjectRequest["kind"][] = [
      "access",
      "rectification",
      "erasure",
      "portability",
      "objection",
    ];
    if (
      typeof body.workerId !== "number" ||
      !kinds.includes(body.kind as DataSubjectRequest["kind"])
    ) {
      return NextResponse.json({ ok: false, message: "workerId and valid kind required." }, { status: 422 });
    }
    const result = await createDsrRequest({
      workerId: body.workerId,
      kind: body.kind as DataSubjectRequest["kind"],
      detail: body.detail ?? "",
    });
    return NextResponse.json(result, { status: result.ok ? 200 : 422 });
  }

  if (body.action === "update_dsr") {
    const statuses: DataSubjectRequest["status"][] = [
      "received",
      "in_review",
      "fulfilled",
      "rejected",
    ];
    if (
      typeof body.id !== "number" ||
      !statuses.includes(body.status as DataSubjectRequest["status"])
    ) {
      return NextResponse.json({ ok: false, message: "id and valid status required." }, { status: 422 });
    }
    const result = await updateDsrStatus(
      body.id,
      body.status as DataSubjectRequest["status"],
    );
    return NextResponse.json(result, { status: result.ok ? 200 : 422 });
  }

  return NextResponse.json({ ok: false, message: "Unknown action." }, { status: 422 });
}
