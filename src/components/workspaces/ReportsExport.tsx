"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { useLiveOverview } from "@/lib/use-live";
import { useToast } from "@/components/motion/Toast";
import { formatTime } from "@/lib/utils";
import type { OverviewPayload } from "@/lib/types";

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (cell: string | number) => {
    let str = String(cell ?? "");
    // Formula-injection guard: neutralize cells that start with = + - @.
    if (/^[=+\-@]/.test(str)) str = `'${str}`;
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join(
    "\n",
  );
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsExport({ initial }: { initial: OverviewPayload }) {
  const { data } = useLiveOverview(initial);
  const toast = useToast();
  const [exporting, setExporting] = useState<string | null>(null);

  const exportAttendanceCsv = () => {
    const headers = [
      "Employee Code",
      "Full Name",
      "Department",
      "Barangay",
      "Zone",
      "Clock In",
      "Clock Out",
      "Hours",
      "Break (min)",
      "Status",
      "Recorded by",
    ];
    const rows = data.attendance.map((r) => [
      r.workerCode,
      r.workerName,
      r.department,
      r.barangay,
      r.zoneName,
      formatTime(r.clockInAt),
      formatTime(r.clockOutAt),
      r.hours.toFixed(2),
      r.breakMinutes,
      r.status,
      r.note?.toLowerCase().includes("gate") ? "Gate scan" : r.method,
    ]);
    downloadCsv("aven-baybayin-cove-attendance.csv", headers, rows);
    toast.push({
      title: "CSV downloaded",
      description: `Exported ${rows.length} verified attendance rows.`,
      tone: "success",
    });
  };

  const exportFairnessCsv = () => {
    const headers = [
      "Employee Code",
      "Full Name",
      "Department",
      "Barangay",
      "Hourly Rate (PHP)",
      "Fairness Score",
      "Punctuality (%)",
      "Weekend Shifts",
      "Holiday Shifts",
      "Night Shifts",
    ];
    const rows = data.workers.map((w) => [
      w.code,
      w.fullName,
      w.department,
      w.barangay,
      w.hourlyRate.toFixed(2),
      w.fairnessScore,
      w.punctualityScore,
      w.weekendShifts,
      w.holidayShifts,
      w.nightShifts,
    ]);
    downloadCsv("aven-fairness-workload-audit.csv", headers, rows);
    toast.push({
      title: "Fairness CSV downloaded",
      description: `Team Fairness Index ${data.fairness.index}/100 across ${rows.length} staff.`,
      tone: "success",
    });
  };

  const exportPdf = async (kind: "attendance" | "fairness") => {
    setExporting(kind);
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "pt", format: "a4" });

      doc.setFillColor(11, 42, 58);
      doc.rect(0, 0, 595, 86, "F");
      doc.setTextColor(248, 245, 238);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text("AVEN · Baybayin Cove Resort", 40, 38);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(
        kind === "attendance"
          ? "IS SYSTEM attendance report · AVEN Baybayin Cove Resort"
          : "IS SYSTEM Workload Fairness & Community Hiring Report · Brgy. Look",
        40,
        58,
      );
      doc.text(`Generated: ${new Date().toLocaleString("en-PH")}`, 40, 72);

      doc.setTextColor(10, 26, 34);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text(
        `On Duty: ${data.stats.onSite}   |   Late: ${data.stats.late}   |   Absent: ${data.stats.absent}   |   Fairness Index: ${data.fairness.index}/100   |   Local Hires: ${data.stats.localHirePct}%`,
        40,
        112,
      );

      let y = 142;
      doc.setFontSize(9);

      if (kind === "attendance") {
        doc.setFont("helvetica", "bold");
        doc.text("CODE", 40, y);
        doc.text("EMPLOYEE", 96, y);
        doc.text("ZONE", 242, y);
        doc.text("IN", 362, y);
        doc.text("HRS", 422, y);
        doc.text("STATUS", 468, y);
        y += 8;
        doc.line(40, y, 555, y);
        y += 14;
        doc.setFont("helvetica", "normal");

        for (const row of data.attendance.slice(0, 34)) {
          if (y > 780) {
            doc.addPage();
            y = 56;
          }
          doc.text(row.workerCode, 40, y);
          doc.text(row.workerName.slice(0, 26), 96, y);
          doc.text(row.zoneName.slice(0, 20), 242, y);
          doc.text(formatTime(row.clockInAt), 362, y);
          doc.text(row.hours.toFixed(2), 422, y);
          doc.text(row.status.toUpperCase(), 468, y);
          y += 16;
        }
      } else {
        doc.setFont("helvetica", "bold");
        doc.text("CODE", 40, y);
        doc.text("EMPLOYEE", 96, y);
        doc.text("BARANGAY", 242, y);
        doc.text("FAIRNESS", 362, y);
        doc.text("PUNCTUAL", 426, y);
        doc.text("RATE/HR", 494, y);
        y += 8;
        doc.line(40, y, 555, y);
        y += 14;
        doc.setFont("helvetica", "normal");

        for (const w of data.workers.slice(0, 34)) {
          if (y > 780) {
            doc.addPage();
            y = 56;
          }
          doc.text(w.code, 40, y);
          doc.text(w.fullName.slice(0, 26), 96, y);
          doc.text(w.barangay.slice(0, 20), 242, y);
          doc.text(`${w.fairnessScore}/100`, 362, y);
          doc.text(`${w.punctualityScore}%`, 426, y);
          doc.text(`PHP ${w.hourlyRate.toFixed(2)}`, 494, y);
          y += 16;
        }
      }

      doc.save(
        kind === "attendance"
          ? "aven-baybayin-cove-attendance.pdf"
          : "aven-fairness-community-report.pdf",
      );
      toast.push({
        title: "PDF Report generated",
        description: "Official IS SYSTEM PDF downloaded to your device.",
        tone: "success",
      });
    } catch (error) {
      console.error(error);
      toast.push({ title: "PDF export failed", tone: "warning" });
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="mt-1 font-display text-[clamp(1.6rem,3vw,2.1rem)] font-semibold text-[var(--fg-heading)]">
          Attendance and workload reports
        </h2>
        <p className="mt-1 text-[13px] text-[var(--fg-muted)]">
          Download attendance records and the workload fairness summary as CSV or PDF.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="surface-paper flex flex-col justify-between rounded-[10px] p-6">
          <div>
            <span className="tide-tag">Attendance</span>
            <h3 className="mt-4 font-display text-[21px] font-semibold text-[var(--fg-heading)]">
              Attendance and hours worked
            </h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--fg-muted)]">
              All {data.attendance.length} records with clock-in and clock-out times, hours, breaks and late flags.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={exportAttendanceCsv}
              className="inline-flex h-11 items-center gap-2 rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-4 text-[12px] font-semibold hover:border-[#0A5C8A]"
            >
              <FileSpreadsheet className="size-4 text-[#0A5C8A]" /> Download CSV
            </button>
            <button
              type="button"
              onClick={() => void exportPdf("attendance")}
              disabled={exporting === "attendance"}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#14212B] px-5 text-[12px] font-semibold text-[#FFFFFF]"
            >
              <FileText className="size-4 text-[#7DC4E4]" />
              {exporting === "attendance" ? "Generating…" : "Download PDF"}
            </button>
          </div>
        </section>

        <section className="surface-paper flex flex-col justify-between rounded-[10px] p-6">
          <div>
            <span className="tide-tag">Workload</span>
            <h3 className="mt-4 font-display text-[21px] font-semibold text-[var(--fg-heading)]">
              Workload fairness by employee
            </h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--fg-muted)]">
              All {data.workers.length} AVEN employees with barangay residency tags ({data.stats.localHirePct}% local), weighted Fairness Scores ({data.fairness.index}/100 team), and weekend/holiday balance.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={exportFairnessCsv}
              className="inline-flex h-11 items-center gap-2 rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-4 text-[12px] font-semibold hover:border-[#0A5C8A]"
            >
              <Download className="size-4 text-[#0A5C8A]" /> Download CSV
            </button>
            <button
              type="button"
              onClick={() => void exportPdf("fairness")}
              disabled={exporting === "fairness"}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#F0B323] px-5 text-[12px] font-bold text-[#14212B]"
            >
              <FileText className="size-4" />
              {exporting === "fairness" ? "Generating…" : "Download PDF"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
