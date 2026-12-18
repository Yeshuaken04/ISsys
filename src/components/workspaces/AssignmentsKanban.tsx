"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { useLiveOverview } from "@/lib/use-live";
import { useToast } from "@/components/motion/Toast";
import { ZONE_CODE, avatarStyle, cn, initials } from "@/lib/utils";
import type { OverviewPayload, ZoneTask } from "@/lib/types";

const COLUMNS: { key: ZoneTask["status"]; label: string; desc: string }[] = [
  { key: "todo", label: "To Do", desc: "Queued for current shift" },
  { key: "in_progress", label: "In Progress", desc: "Crew actively working" },
  { key: "done", label: "Done", desc: "Verified by shift lead" },
];

export default function AssignmentsKanban({ initial }: { initial: OverviewPayload }) {
  const { data } = useLiveOverview(initial);
  const toast = useToast();
  const [tasks, setTasks] = useState<ZoneTask[]>(initial.tasks);
  // Pick up tasks added or changed elsewhere (new assignment form, other desks).
  const [seen, setSeen] = useState(data.tasks);
  if (seen !== data.tasks) {
    setSeen(data.tasks);
    setTasks(data.tasks);
  }
  const [zoneFilter, setZoneFilter] = useState<string>("all");

  const filtered =
    zoneFilter === "all" ? tasks : tasks.filter((t) => t.zoneSlug === zoneFilter);

  const move = async (task: ZoneTask, next: ZoneTask["status"]) => {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)));
    try {
      await fetch("/api/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: task.id, status: next }),
      });
      toast.push({
        title: "Assignment updated",
        description: `"${task.title}" → ${next.replace("_", " ")}`,
        tone: "success",
      });
    } catch {
      toast.push({ title: "Saved locally (offline)", tone: "info" });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11.5px] text-[#0A5C8A] font-medium">
            Work Assignments · 6 AVEN Zones
          </p>
          <h2 className="mt-1 font-display text-[clamp(1.6rem,3vw,2.1rem)] font-semibold text-[var(--fg-heading)]">
            Daily Cove Task Board
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setZoneFilter("all")}
            className={cn(
              "rounded-[4px] border px-3 py-1.5 text-[12px] font-medium",
              zoneFilter === "all"
                ? "border-[#14212B] bg-[#14212B] text-[#FFFFFF]"
                : "border-[var(--hairline-strong)] text-[var(--fg-muted)]",
            )}
          >
            All ({tasks.length})
          </button>
          {data.zones.map((z) => (
            <button
              key={z.slug}
              type="button"
              onClick={() => setZoneFilter(z.slug)}
              className={cn(
                "rounded-[4px] border px-3 py-1.5 text-[12px] font-medium",
                zoneFilter === z.slug
                  ? "border-[#14212B] bg-[#14212B] text-[#FFFFFF]"
                  : "border-[var(--hairline-strong)] text-[var(--fg-muted)]",
              )}
            >
              {ZONE_CODE[z.kind]} {z.kind}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const items = filtered.filter((t) => t.status === col.key);
          return (
            <section key={col.key} className="surface-paper flex min-h-[420px] flex-col rounded-[10px] p-4">
              <div className="flex items-baseline justify-between border-b border-[var(--hairline)] pb-3">
                <div>
                  <h3 className="font-display text-[16px] font-semibold text-[var(--fg-heading)]">
                    {col.label}
                  </h3>
                  <p className="text-[11.5px] text-[var(--fg-muted)] font-medium">
                    {col.desc}
                  </p>
                </div>
                <span className="font-mono text-[12px] font-bold text-[#0A5C8A]">
                  {items.length}
                </span>
              </div>

              <ul className="mt-4 flex flex-1 flex-col gap-3">
                {items.map((task) => (
                  <li
                    key={task.id}
                    className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11.5px] font-medium">
                      <span className="text-[#0A5C8A]">{task.zoneName}</span>
                      <span
                        className={cn(
                          "rounded-[4px] px-1.5 py-0.5 font-bold",
                          task.priority === "urgent"
                            ? "bg-[#F0B323]/20 text-[#7A5200]"
                            : "bg-[var(--surface-muted)] text-[var(--fg-muted)]",
                        )}
                      >
                        {task.priority}
                      </span>
                    </div>
                    <p className="mt-2 text-[13.5px] font-semibold leading-snug text-[var(--fg-heading)]">
                      {task.title}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--hairline)] pt-2.5">
                      <span className="flex items-center gap-2">
                        <span
                          className="grid size-6 place-items-center rounded-[4px] font-display text-[10px] font-bold"
                          style={avatarStyle(task.assigneeHue)}
                        >
                          {initials(task.assigneeName)}
                        </span>
                        <span className="text-[12px] text-[var(--fg-muted)]">
                          {task.assigneeName.split(" ").slice(0, 2).join(" ")}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[var(--fg-muted)]">
                        <Clock className="size-3" /> {task.dueTime}
                      </span>
                    </div>

                    <div className="mt-3 flex gap-1.5">
                      {col.key !== "in_progress" ? (
                        <button
                          type="button"
                          onClick={() => void move(task, "in_progress")}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-[4px] border border-[var(--hairline-strong)] py-1.5 text-[11.5px] hover:border-[#0A5C8A] font-medium"
                        >
                          In Progress <ArrowRight className="size-3" />
                        </button>
                      ) : null}
                      {col.key !== "done" ? (
                        <button
                          type="button"
                          onClick={() => void move(task, "done")}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-[4px] bg-[#14212B] py-1.5 text-[11.5px] text-[#FFFFFF] font-medium"
                        >
                          <CheckCircle2 className="size-3 text-[#7DC4E4]" /> Done
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
