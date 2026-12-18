import { NextResponse } from "next/server";
import { getOverview, updateApplicantStage } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const overview = await getOverview();
  return NextResponse.json({ applicants: overview.applicants });
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      id?: number;
      stage?: "applicant" | "interview" | "trial" | "hired";
    };
    if (!body.id || !body.stage) {
      return NextResponse.json({ ok: false }, { status: 422 });
    }
    const res = await updateApplicantStage(body.id, body.stage);
    return NextResponse.json(res);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
