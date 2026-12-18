import { NextResponse } from "next/server";
import { getSystemSettings, updateSystemSettings } from "@/lib/data";
import { requirePermission, requireSession } from "@/lib/guard";

export const dynamic = "force-dynamic";

/** System-wide scanner policy. Readable by any operator, editable by admins. */
export async function GET() {
  const guard = await requireSession();
  if (!guard.ok) return guard.response;
  return NextResponse.json({ ok: true, settings: await getSystemSettings() });
}

export async function PATCH(request: Request) {
  const guard = await requirePermission("settings.system");
  if (!guard.ok) return guard.response;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed payload." }, { status: 400 });
  }
  const settings = await updateSystemSettings(body ?? {});
  return NextResponse.json({ ok: true, settings, message: "Scanner policy saved." });
}
