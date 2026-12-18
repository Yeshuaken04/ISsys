import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const overview = await getOverview();
    return Response.json({
      ok: true,
      mode: "demo",
      workers: overview.workers.length,
      generatedAt: overview.generatedAt,
    });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
