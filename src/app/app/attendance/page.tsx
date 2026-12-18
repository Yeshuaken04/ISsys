import type { Metadata } from "next";
import LiveAttendanceWorkspace from "@/components/workspaces/LiveAttendanceWorkspace";
import AttendanceRecorder from "@/components/workspaces/AttendanceRecorder";
import { getOverview } from "@/lib/data";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Attendance" };

export default async function Page() {
  const [overview, session] = await Promise.all([getOverview(), getSession()]);
  return (
    <div className="flex flex-col gap-5">
      {can(session?.role, "workforce.manage") ? (
        <AttendanceRecorder
          workers={overview.workers
            .filter((w) => w.status !== "suspended")
            .map((w) => ({ id: w.id, code: w.code, name: w.fullName }))
            .sort((a, b) => a.name.localeCompare(b.name))}
        />
      ) : null}
      <LiveAttendanceWorkspace initial={overview} />
    </div>
  );
}
