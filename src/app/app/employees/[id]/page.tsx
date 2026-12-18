import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Employee201File from "@/components/workspaces/Employee201File";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Employee 201 File" };

export default async function EmployeeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numericId = Number(id);
  const overview = await getOverview();
  const worker = overview.workers.find(
    (w) => w.id === numericId || w.code.toLowerCase() === id.toLowerCase(),
  );
  if (!worker) notFound();
  return <Employee201File worker={worker} overview={overview} />;
}
