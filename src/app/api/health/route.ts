import { isDbEnabled } from "@/db";

export const dynamic = "force-dynamic";

/** Public liveness probe — no data, no counts. */
export async function GET() {
  return Response.json({ ok: true, mode: isDbEnabled ? "supabase" : "demo", time: new Date().toISOString() });
}
