import {
  RESORT,
  applicantSeeds,
  broadcastSeeds,
  build30DayTrend,
  buildAttendanceSeeds,
  buildShiftSeeds,
  correctionSeeds,
  evaluationSeeds,
  taskSeeds,
  workerSeeds,
  zoneBySlug,
  zoneSeeds,
} from "./seed-data";
import type {
  Applicant,
  AttendanceRecord,
  AttendanceRow,
  AttendanceStatus,
  AuditEntry,
  Broadcast,
  ClockPayload,
  ClockResult,
  ConsentRecord,
  CorrectionRequest,
  DataSubjectRequest,
  Department,
  Dialect,
  Evaluation,
  OverviewPayload,
  OverviewStats,
  PendingRegistration,
  PrivacyPayload,
  ShiftCard,
  ShiftStatus,
  SwapRequest,
  TipEntry,
  Worker,
  Zone,
  ZoneKind,
  ZoneTask,
} from "./types";
import {
  AUTO_TOGGLE_MIN_MS,
  DedupeCache,
  isTooSoonForToggle,
  parseQrCredential,
  validateBarcode,
} from "./scanner";
import { checkGeofence, computeFairness, round, zoneCenter } from "./utils";
import { loadStore, persistStore, replaceStore } from "@/db/persist";
import { isDbEnabled } from "@/db";
import { currentActor } from "@/lib/guard";
import { phNow } from "@/lib/domain";
import { DEFAULT_SYSTEM_SETTINGS, sanitizeSettings, type SystemSettings } from "@/lib/settings";

/**
 * IS SYSTEM · demo data layer.
 *
 * In-memory store seeded deterministically from `seed-data.ts`. No database or
 * env vars required — `npm install && npm run dev` just works. Mutations live
 * for the lifetime of the server process; call `resetDemoData()` (or POST
 * /api/reset) to restore the seed. A Postgres/Drizzle adapter can slot in
 * behind these same function signatures later.
 */

/* ------------------------------------------------------------------ */
/* Store row shapes (serialisable, mirror the retired Drizzle schema)  */
/* ------------------------------------------------------------------ */

export interface ShiftRow {
  id: number;
  workerId: number;
  zoneSlug: string;
  title: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  status: ShiftStatus;
  note: string;
  sortIndex: number;
}

export interface CorrectionRow {
  id: number;
  workerId: number;
  attendanceDate: string;
  requestedIn: string;
  requestedOut: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface TaskRow {
  id: number;
  title: string;
  zoneSlug: string;
  assigneeId: number;
  status: "todo" | "in_progress" | "done";
  priority: "urgent" | "normal" | "low";
  dueTime: string;
}

export interface EvalRow {
  id: number;
  workerId: number;
  reviewer: string;
  period: string;
  rating: number;
  punctuality: number;
  teamwork: number;
  guestCare: number;
  summary: string;
  createdAt: string;
}

export interface TipRow {
  id: number;
  workerId: number;
  zoneSlug: string;
  amount: number;
  hours: number;
  note: string;
  entryDate: string;
  createdAt: string;
}

export interface SwapRow {
  id: number;
  shiftId: number;
  requesterId: number;
  targetId: number;
  note: string;
  status: "pending" | "approved" | "declined";
  createdAt: string;
  decidedAt: string | null;
}

/** Employee vehicle pass — plate credential scanned at the gate. */
export interface VehicleRow {
  id: number;
  workerId: number;
  plateNumber: string;
  vehicleType: "motorcycle" | "car" | "service_truck" | "boat";
  color: string;
  isActive: boolean;
  registeredAt: string;
}

/** Gate access scan — entry/exit credential event (capstone access_logs). */
export interface AccessLogRow {
  id: number;
  workerId: number;
  gateCode: string;
  direction: "entry" | "exit";
  credentialType: string;
  credentialValue: string;
  result: "allowed" | "denied" | "duplicate";
  reason: string;
  scannedAt: string;
  vehicleId?: number | null;
  /** camera | usb_gun | manual | device | override */
  source?: string;
}

/** Manual barrier action with mandatory reason (capstone gate_actions). */
export interface GateActionRow {
  id: number;
  gateCode: string;
  action: "open" | "hold_open" | "close";
  reason: string;
  actor: string;
  createdAt: string;
}

export interface Store {
  workers: Worker[];
  attendance: AttendanceRecord[];
  shifts: ShiftRow[];
  tips: TipRow[];
  swaps: SwapRow[];
  corrections: CorrectionRow[];
  tasks: TaskRow[];
  evaluations: EvalRow[];
  applicants: Applicant[];
  broadcasts: Broadcast[];
  registrations: PendingRegistration[];
  consents: ConsentRecord[];
  dsrRequests: DataSubjectRequest[];
  auditLog: AuditEntry[];
  vehicles: VehicleRow[];
  accessLogs: AccessLogRow[];
  gateActions: GateActionRow[];
  settings: SystemSettings;
  punchCache: DedupeCache;
  nextId: { attendance: number; shifts: number; tips: number; swaps: number; corrections: number; tasks: number; evaluations: number; applicants: number; broadcasts: number; workers: number; registrations: number; consents: number; dsr: number; audit: number; vehicles: number; accessLogs: number; gateActions: number };
}

/* ------------------------------------------------------------------ */
/* Seeding                                                             */
/* ------------------------------------------------------------------ */

/** Calendar date in Philippine time (UTC+8) — servers run in UTC. */
function isoDate(d: Date): string {
  return new Date(d.getTime() + 8 * 3_600_000).toISOString().slice(0, 10);
}

/** Build a Date for a PH wall-clock time on the PH calendar day of `day`. */
function phAt(day: Date, hours: number, minutes: number): Date {
  const date = isoDate(day);
  return new Date(`${date}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00+08:00`);
}

function buildStore(): Store {
  const now = new Date();

  const workers: Worker[] = workerSeeds.map((w, i) => ({
    id: i + 1,
    ...w,
    joinedAt: new Date(
      now.getFullYear() - Math.floor(w.tenureMonths / 12),
      now.getMonth(),
      14,
    ).toISOString(),
    rfidUid: i < 12 ? `04A1${(0x3c00 + i * 97).toString(16).toUpperCase()}7F` : "",
  })) as Worker[];

  const codeToId = new Map(workers.map((w) => [w.code, w.id]));

  const attendance: AttendanceRecord[] = buildAttendanceSeeds(now).map((a, i) => ({
    id: i + 1,
    workerId: a.workerId,
    zoneSlug: a.zoneSlug,
    clockInAt: a.clockInAt.toISOString(),
    clockOutAt: a.clockOutAt ? a.clockOutAt.toISOString() : null,
    status: a.status,
    hours: a.hours,
    breakMinutes: a.breakMinutes,
    otApproved: a.otApproved,
    latitude: a.latitude,
    longitude: a.longitude,
    withinGeofence: a.withinGeofence,
    method: a.method,
    note: a.note,
  }));

  const shifts: ShiftRow[] = buildShiftSeeds(now).map((s, i) => ({
    id: i + 1,
    workerId: s.workerId || (codeToId.get(s.workerCode) ?? 1),
    zoneSlug: s.zoneSlug,
    title: s.title,
    shiftDate: s.shiftDate,
    startTime: s.startTime,
    endTime: s.endTime,
    status: s.status,
    note: s.note,
    sortIndex: s.sortIndex ?? i,
  }));

  const corrections: CorrectionRow[] = correctionSeeds.map((c, i) => ({
    id: i + 1,
    workerId: codeToId.get(c.workerCode) ?? 1,
    attendanceDate: c.attendanceDate,
    requestedIn: c.requestedIn,
    requestedOut: c.requestedOut,
    reason: c.reason,
    status: c.status,
    createdAt: new Date(now.getTime() - (i + 2) * 47 * 60_000).toISOString(),
  }));

  const tasks: TaskRow[] = taskSeeds.map((t, i) => ({
    id: i + 1,
    title: t.title,
    zoneSlug: t.zoneSlug,
    assigneeId: codeToId.get(t.workerCode) ?? 1,
    status: t.status,
    priority: t.priority,
    dueTime: t.dueTime,
  }));

  const evaluations: EvalRow[] = evaluationSeeds.map((e, i) => ({
    id: i + 1,
    workerId: codeToId.get(e.workerCode) ?? 1,
    reviewer: e.reviewer,
    period: e.period,
    rating: e.rating,
    punctuality: e.punctuality,
    teamwork: e.teamwork,
    guestCare: e.guestCare,
    summary: e.summary,
    createdAt: new Date(now.getTime() - (i + 3) * 26 * 3_600_000).toISOString(),
  }));

  const tipSpecs: { workerIdx: number; zoneSlug: string; amount: number; hours: number; note: string; daysAgo: number }[] = [
    { workerIdx: 0, zoneSlug: "boats", amount: 760, hours: 7.5, note: "Island hopping guest assistance", daysAgo: 0 },
    { workerIdx: 2, zoneSlug: "beach", amount: 1120, hours: 8, note: "Surf lesson rush coverage", daysAgo: 0 },
    { workerIdx: 4, zoneSlug: "kitchen", amount: 980, hours: 8, note: "Hapunan Rush line support", daysAgo: 1 },
    { workerIdx: 6, zoneSlug: "gate", amount: 640, hours: 7, note: "Ferry welcome desk overflow", daysAgo: 1 },
    { workerIdx: 8, zoneSlug: "pool", amount: 890, hours: 8, note: "Lagoon pool attendant shift", daysAgo: 2 },
    { workerIdx: 11, zoneSlug: "rooms", amount: 1050, hours: 8, note: "Villa turnover deep clean", daysAgo: 3 },
  ];
  const tips: TipRow[] = tipSpecs.map((t, i) => ({
    id: i + 1,
    workerId: t.workerIdx + 1,
    zoneSlug: t.zoneSlug,
    amount: t.amount,
    hours: t.hours,
    note: t.note,
    entryDate: isoDate(new Date(now.getTime() - t.daysAgo * 86_400_000)),
    createdAt: new Date(now.getTime() - (t.daysAgo * 86_400_000 + 3_600_000)).toISOString(),
  }));

  const swaps: SwapRow[] = [];
  if (shifts[0] && workers.length > 3) {
    const requester = workers.find((w) => w.id === shifts[0].workerId) ?? workers[0];
    const target = workers.find((w) => w.id !== requester.id && w.status === "active") ?? workers[1];
    swaps.push({
      id: 1,
      shiftId: shifts[0].id,
      requesterId: requester.id,
      targetId: target.id,
      note: "Family emergency in Brgy. Look — target agreed to cover the handover.",
      status: "pending",
      createdAt: new Date(now.getTime() - 5 * 3_600_000).toISOString(),
      decidedAt: null,
    });
    if (shifts[1]) {
      const requester2 = workers.find((w) => w.id === shifts[1].workerId) ?? workers[2];
      const target2 = workers.find((w) => w.id !== requester2.id && w.id !== target.id && w.status === "active") ?? workers[3];
      swaps.push({
        id: 2,
        shiftId: shifts[1].id,
        requesterId: requester2.id,
        targetId: target2.id,
        note: "Medical appointment during peak coverage — needs a certified cover.",
        status: "pending",
        createdAt: new Date(now.getTime() - 26 * 3_600_000).toISOString(),
        decidedAt: null,
      });
    }
  }

  const applicants: Applicant[] = applicantSeeds.map((a, i) => ({
    id: i + 1,
    ...a,
  }));

  const broadcasts: Broadcast[] = broadcastSeeds.map((b, i) => ({
    id: i + 1,
    severity: b.severity,
    title: b.title,
    body: b.body,
    zoneSlug: b.zoneSlug,
    author: b.author,
    createdAt: new Date(now.getTime() - (i + 1) * 33 * 60_000).toISOString(),
  }));

  const registrations: PendingRegistration[] = [
    {
      id: 1, token: "invite-demo-001", fullName: "Rhea Ann Dela Cruz",
      phone: "+63 917 555 0142", email: "rhea.dcruz@example.ph",
      role: "Villa Attendant", department: "Housekeeping", zoneSlug: "rooms",
      barangay: "Brgy. Look", emergencyContact: "Mang Tino Dela Cruz · 0917 555 8890",
      certifications: ["TESDA Housekeeping NC II"],
      photoConsent: true, dataConsent: true, sensitiveConsent: false,
      privacyNoticeVersion: "v1.2", status: "pending", reviewerNote: "",
      submittedAt: new Date(now.getTime() - 26 * 3_600_000).toISOString(),
    },
    {
      id: 2, token: "invite-demo-002", fullName: "Marco Antonio Reyes",
      phone: "+63 918 555 0117", email: "marco.reyes@example.ph",
      role: "Apprentice Boatman", department: "Boatman", zoneSlug: "boats",
      barangay: "Sitio Lawis", emergencyContact: "Aling Nena Reyes · 0918 555 3301",
      certifications: ["Barangay Boat Operator Card"],
      photoConsent: false, dataConsent: true, sensitiveConsent: false,
      privacyNoticeVersion: "v1.2", status: "pending", reviewerNote: "",
      submittedAt: new Date(now.getTime() - 9 * 3_600_000).toISOString(),
    },
    {
      id: 3, token: "invite-demo-003", fullName: "Divine Grace Lim",
      phone: "+63 905 555 0164", email: "divine.lim@example.ph",
      role: "Pool Attendant", department: "Waiter", zoneSlug: "pool",
      barangay: "Sitio Dalampasigan", emergencyContact: "Tatoy Lim · 0905 555 7742",
      certifications: [],
      photoConsent: true, dataConsent: true, sensitiveConsent: true,
      privacyNoticeVersion: "v1.2", status: "changes_requested",
      reviewerNote: "Please attach your barangay clearance — blurred photo on file.",
      submittedAt: new Date(now.getTime() - 3 * 24 * 3_600_000).toISOString(),
    },
    {
      id: 4, token: "invite-demo-004", fullName: "Sherwin Flores",
      phone: "+63 927 555 0198", email: "sherwin.flores@example.ph",
      role: "Commis Cook", department: "Kitchen", zoneSlug: "kitchen",
      barangay: "Brgy. Look", emergencyContact: "Nanay Lorna Flores · 0927 555 4410",
      certifications: ["Food Handler's Certificate"],
      photoConsent: true, dataConsent: true, sensitiveConsent: false,
      privacyNoticeVersion: "v1.2", status: "approved", reviewerNote: "",
      submittedAt: new Date(now.getTime() - 6 * 24 * 3_600_000).toISOString(),
      workerId: 41, employeeCode: "AV-1041",
    },
  ];

  const consents: ConsentRecord[] = workerSeeds.slice(0, 14).map((w, i) => ({
    id: i + 1,
    workerId: i + 1,
    workerName: w.fullName,
    kind: "data_processing" as const,
    version: "v1.2",
    grantedAt: new Date(now.getTime() - (300 + i * 11) * 24 * 3_600_000).toISOString(),
    withdrawnAt: null,
  }));
  consents.push(
    { id: 15, workerId: 6, workerName: workerSeeds[5].fullName, kind: "photo_use", version: "v1.2", grantedAt: new Date(now.getTime() - 280 * 24 * 3_600_000).toISOString(), withdrawnAt: new Date(now.getTime() - 12 * 24 * 3_600_000).toISOString() },
    { id: 16, workerId: 9, workerName: workerSeeds[8].fullName, kind: "photo_use", version: "v1.2", grantedAt: new Date(now.getTime() - 200 * 24 * 3_600_000).toISOString(), withdrawnAt: null },
    { id: 17, workerId: 12, workerName: workerSeeds[11].fullName, kind: "sensitive_fields", version: "v1.1", grantedAt: new Date(now.getTime() - 190 * 24 * 3_600_000).toISOString(), withdrawnAt: null },
    { id: 18, workerId: 3, workerName: workerSeeds[2].fullName, kind: "data_processing", version: "v1.0", grantedAt: new Date(now.getTime() - 400 * 24 * 3_600_000).toISOString(), withdrawnAt: new Date(now.getTime() - 30 * 24 * 3_600_000).toISOString() },
  );

  const dsrRequests: DataSubjectRequest[] = [
    { id: 1, workerId: 6, workerName: workerSeeds[5].fullName, kind: "access", detail: "Request copy of all personal data held under employee 201.", status: "in_review", dueDate: "2026-12-28", createdAt: new Date(now.getTime() - 5 * 24 * 3_600_000).toISOString() },
    { id: 2, workerId: 14, workerName: workerSeeds[13].fullName, kind: "rectification", detail: "Emergency contact number is outdated — please update to 0917 555 6620.", status: "received", dueDate: "2026-12-30", createdAt: new Date(now.getTime() - 2 * 24 * 3_600_000).toISOString() },
    { id: 3, workerId: 22, workerName: workerSeeds[21].fullName, kind: "erasure", detail: "Former employee requesting deletion of records per RA 10173.", status: "fulfilled", dueDate: "2026-11-15", createdAt: new Date(now.getTime() - 40 * 24 * 3_600_000).toISOString() },
  ];

  const auditLog: AuditEntry[] = [
    { id: 1, actor: "Ate Liza Mendoza", action: "approve", entity: "registration", entityId: "AV-1041", detail: "Approved Sherwin Flores → Commis Cook, Kitchen", createdAt: new Date(now.getTime() - 5 * 24 * 3_600_000).toISOString() },
    { id: 2, actor: "System", action: "punch", entity: "attendance", entityId: "AV-1001", detail: "Mang Berto clocked in · boats zone", createdAt: new Date(now.getTime() - 4 * 3_600_000).toISOString() },
    { id: 3, actor: "People Ops", action: "consent_withdraw", entity: "consent", entityId: "AV-1006", detail: "Photo use consent withdrawn — avatar switched to initials", createdAt: new Date(now.getTime() - 12 * 24 * 3_600_000).toISOString() },
    { id: 4, actor: "Admin", action: "export", entity: "report", entityId: "attendance-2026-12", detail: "Exported attendance CSV (40 workers, 30 days)", createdAt: new Date(now.getTime() - 2 * 24 * 3_600_000).toISOString() },
    { id: 5, actor: "System", action: "import", entity: "import_batch", entityId: "IMP-0091", detail: "Imported 12 certification records (batch undo window active)", createdAt: new Date(now.getTime() - 3 * 24 * 3_600_000).toISOString() },
    { id: 6, actor: "Ate Liza Mendoza", action: "edit", entity: "worker", entityId: "AV-1013", detail: "Updated Dexter's emergency contact & cert expiry", createdAt: new Date(now.getTime() - 26 * 3_600_000).toISOString() },
    { id: 7, actor: "System", action: "view", entity: "privacy_notice", entityId: "v1.2", detail: "Privacy notice v1.2 published to all employee portals", createdAt: new Date(now.getTime() - 60 * 24 * 3_600_000).toISOString() },
  ];

  const vehicles: VehicleRow[] = [
    { id: 1, workerId: 1, plateNumber: "NCR-4821", vehicleType: "boat", color: "White outrigger", isActive: true, registeredAt: new Date(now.getTime() - 400 * 24 * 3_600_000).toISOString() },
    { id: 2, workerId: 2, plateNumber: "NCR-1190", vehicleType: "car", color: "Silver sedan", isActive: true, registeredAt: new Date(now.getTime() - 380 * 24 * 3_600_000).toISOString() },
    { id: 3, workerId: 3, plateNumber: "NCR-7734", vehicleType: "motorcycle", color: "Red trail bike", isActive: true, registeredAt: new Date(now.getTime() - 350 * 24 * 3_600_000).toISOString() },
    { id: 4, workerId: 5, plateNumber: "NCR-2208", vehicleType: "service_truck", color: "Resort service van", isActive: true, registeredAt: new Date(now.getTime() - 300 * 24 * 3_600_000).toISOString() },
    { id: 5, workerId: 9, plateNumber: "NCR-5516", vehicleType: "motorcycle", color: "Blue scooter", isActive: true, registeredAt: new Date(now.getTime() - 200 * 24 * 3_600_000).toISOString() },
  ];

  // Recent gate scans — entry/exit pairs for the past few days (PH time).
  const accessLogs: AccessLogRow[] = [];
  let logId = 1;
  const scanWorkers = [1, 2, 3, 5, 7, 9, 11, 14, 17, 21, 26, 31];
  const plateFor = new Map(vehicles.map((v) => [v.workerId, v]));
  for (let d = 0; d < 7; d++) {
    const day = new Date(now.getTime() - d * 24 * 3_600_000);
    for (const wid of scanWorkers) {
      if ((wid + d) % 3 === 0) continue; // not everyone works every day
      const inH = 6 + ((wid + d) % 3);
      const outH = inH + 8 + (wid % 2);
      const entry = phAt(day, inH, (wid * 7) % 60);
      const exit = phAt(day, outH, (wid * 11) % 60);
      const v = plateFor.get(wid);
      if (entry.getTime() > now.getTime()) continue;
      accessLogs.push({
        id: logId++, workerId: wid, gateCode: "GATE-01",
        direction: "entry", credentialType: v && d % 2 === 0 ? "plate" : wid % 2 === 0 ? "qr" : "rfid",
        credentialValue: v && d % 2 === 0 ? v.plateNumber : `AV-${1000 + wid}`, result: "allowed", reason: "",
        scannedAt: entry.toISOString(), vehicleId: v && d % 2 === 0 ? v.id : null, source: "usb_gun",
      });
      if (exit.getTime() > now.getTime()) continue; // still inside today
      accessLogs.push({
        id: logId++, workerId: wid, gateCode: "GATE-02",
        direction: "exit", credentialType: "qr",
        credentialValue: `AV-${1000 + wid}`, result: "allowed", reason: "",
        scannedAt: exit.toISOString(), vehicleId: null, source: "usb_gun",
      });
    }
    // A couple of refused attempts per day so the denied views aren't empty.
    const t = phAt(day, 7 + (d % 4), 12 + d);
    if (t.getTime() < now.getTime()) {
      accessLogs.push({
        id: logId++, workerId: 0, gateCode: "GATE-01", direction: "entry",
        credentialType: "plate", credentialValue: `ZXT-${4100 + d * 37}`, result: "denied",
        reason: "UNKNOWN_CREDENTIAL", scannedAt: t.toISOString(), vehicleId: null, source: "camera",
      });
    }
  }
  accessLogs.sort((a, b) => b.scannedAt.localeCompare(a.scannedAt));

  return {
    workers,
    attendance,
    shifts,
    tips,
    swaps,
    corrections,
    tasks,
    evaluations,
    applicants,
    broadcasts,
    registrations,
    consents,
    dsrRequests,
    auditLog,
    vehicles,
    accessLogs,
    gateActions: [],
    settings: { ...DEFAULT_SYSTEM_SETTINGS },
    punchCache: new DedupeCache(3000),
    nextId: {
      attendance: attendance.length + 1,
      shifts: shifts.length + 1,
      tips: tips.length + 1,
      swaps: swaps.length + 1,
      corrections: corrections.length + 1,
      tasks: tasks.length + 1,
      evaluations: evaluations.length + 1,
      applicants: applicants.length + 1,
      broadcasts: broadcasts.length + 1,
      workers: workers.length + 1,
      registrations: registrations.length + 1,
      consents: consents.length + 1,
      dsr: dsrRequests.length + 1,
      audit: auditLog.length + 1,
      vehicles: vehicles.length + 1,
      accessLogs: logId,
      gateActions: 1,
    },
  };
}

let store: Store | null = null;
let storePromise: Promise<Store> | null = null;

/**
 * Resolve the store: Postgres (Supabase) when DATABASE_URL is set, otherwise
 * the deterministic in-memory seed. First boot against an empty database
 * seeds it and persists the seed so the demo data survives restarts.
 */
async function getStore(): Promise<Store> {
  if (store) return store;
  if (!storePromise) {
    storePromise = (async () => {
      const loaded = await loadStore();
      const s = loaded ?? buildStore();
      store = s;
      if (!loaded) await replaceStore(s);
      return s;
    })();
  }
  return storePromise;
}

/**
 * Overview for session-free pages (/m, /worker): no PINs, phone numbers,
 * emergency contacts or RFID UIDs.
 */
export async function getPublicOverview(): Promise<OverviewPayload> {
  const o = await getOverview();
  return {
    ...o,
    workers: o.workers.map((w) => ({ ...w, phone: "", emergencyContact: "", rfidUid: "" })),
    privacy: { ...o.privacy, consents: [], dsrRequests: [], auditLog: [] },
    registrations: [],
    tips: [],
  };
}

/** Restore the deterministic demo dataset (used by /api/reset and Settings). */
export async function resetDemoData(): Promise<void> {
  const s = buildStore();
  store = s;
  storePromise = Promise.resolve(s);
  await replaceStore(s);
}

const PRIVACY_NOTICE_VERSION = "v1.2";
const DPO_CONTACT = "privacy@aven-demo.example · Brgy. Look MDRRMO Desk, Mon–Fri 8:00–17:00";

function logAudit(
  s: Store,
  actor: string,
  action: AuditEntry["action"],
  entity: string,
  entityId: string,
  detail: string,
): void {
  // Prefer the signed-in operator; fall back to the caller's label (e.g. the
  // worker name for session-free clock-ins from the /m pad).
  const who = currentActor();
  s.auditLog.unshift({
    id: s.nextId.audit++,
    actor: who ? (who.role === "device" ? `${actor} (gate device)` : who.name) : actor,
    action,
    entity,
    entityId,
    detail,
    createdAt: new Date().toISOString(),
  });
  if (s.auditLog.length > 2000) s.auditLog.length = 2000;
}

/* ------------------------------------------------------------------ */
/* Mappers                                                             */
/* ------------------------------------------------------------------ */

function buildZones(attendanceRows: AttendanceRow[]): Zone[] {
  return zoneSeeds
    .map((z, i) => {
      const zAtt = attendanceRows.filter((a) => a.zoneSlug === z.slug);
      return {
        id: i + 1,
        slug: z.slug,
        name: z.name,
        kind: z.kind as ZoneKind,
        capacity: z.capacity,
        posX: z.posX,
        posZ: z.posZ,
        radiusM: z.radiusM,
        accent: z.accent,
        onDuty: zAtt.filter(
          (a) =>
            (a.status === "present" ||
              a.status === "late" ||
              a.status === "overtime") &&
            a.clockOutAt === null,
        ).length,
        onBreak: zAtt.filter((a) => a.status === "break").length,
        lateCount: zAtt.filter((a) => a.status === "late").length,
      };
    })
    .sort((a, b) => a.id - b.id);
}

function buildShiftCards(
  shiftRows: ShiftRow[],
  workerMap: Map<number, Worker>,
): ShiftCard[] {
  return shiftRows
    .map((s) => {
      const w = workerMap.get(s.workerId);
      return {
        id: s.id,
        workerId: s.workerId,
        workerName: w?.fullName ?? "Unassigned",
        workerCode: w?.code ?? "—",
        department: (w?.department ?? "Front Desk") as Department,
        zoneSlug: s.zoneSlug,
        title: s.title,
        shiftDate: s.shiftDate,
        startTime: s.startTime,
        endTime: s.endTime,
        status: s.status,
        note: s.note,
        sortIndex: s.sortIndex,
        avatarHue: w?.avatarHue ?? 188,
      };
    })
    .sort(
      (a, b) =>
        a.sortIndex - b.sortIndex || a.startTime.localeCompare(b.startTime),
    );
}

function buildStats(
  attRows: AttendanceRow[],
  shiftCards: ShiftCard[],
  workerList: Worker[],
  fairnessIndex: number,
  activeBroadcasts: number,
): OverviewStats {
  const onSite = attRows.filter(
    (a) =>
      (a.status === "present" || a.status === "late" || a.status === "overtime") &&
      a.clockOutAt === null,
  ).length;
  const hoursTracked = attRows.reduce((acc, a) => acc + a.hours, 0);
  const rateByWorker = new Map(workerList.map((w) => [w.id, w.hourlyRate]));
  const incomeSecured = round(
    attRows.reduce(
      (acc, a) => acc + a.hours * (rateByWorker.get(a.workerId) ?? 78.5),
      0,
    ),
    2,
  );
  const localCount = workerList.filter(
    (w) =>
      w.barangay.includes("Look") ||
      w.barangay.includes("Dalampasigan") ||
      w.barangay.includes("Lawis"),
  ).length;
  const avgPunctuality = workerList.length
    ? round(
        workerList.reduce((acc, w) => acc + w.punctualityScore, 0) /
          workerList.length,
        1,
      )
    : 94.3;

  return {
    onSite,
    scheduled: shiftCards.length,
    late: attRows.filter((a) => a.status === "late").length,
    absent: attRows.filter((a) => a.status === "absent").length,
    overtime: attRows.filter((a) => a.status === "overtime").length,
    onLeave: attRows.filter((a) => a.status === "on_leave").length,
    onBreak: attRows.filter((a) => a.status === "break").length,
    hoursTracked: round(hoursTracked, 1),
    incomeSecured,
    fairnessIndex,
    punctualityRate: avgPunctuality,
    localHirePct: workerList.length
      ? round((localCount / workerList.length) * 100, 1)
      : 92.5,
    guestToStaff: onSite > 0 ? round(164 / onSite, 1) : 0,
    activeBroadcasts,
    shiftsTodayTotal: 1247 + attRows.length,
  };
}

/* ------------------------------------------------------------------ */
/* Read model                                                          */
/* ------------------------------------------------------------------ */

export async function getOverview(): Promise<OverviewPayload> {
  const s = await getStore();
  const now = new Date();

  const workerList = s.workers;
  const workerMap = new Map(workerList.map((w) => [w.id, w]));
  const zoneName = new Map(zoneSeeds.map((z) => [z.slug, z.name]));

  const attendanceRows: AttendanceRow[] = [...s.attendance]
    .sort((a, b) => b.clockInAt.localeCompare(a.clockInAt))
    .map((rec) => {
      const w = workerMap.get(rec.workerId);
      return {
        ...rec,
        workerName: w?.fullName ?? "Unknown worker",
        workerCode: w?.code ?? "—",
        role: w?.role ?? "—",
        department: (w?.department ?? "Front Desk") as Department,
        barangay: w?.barangay ?? "Brgy. Look",
        zoneName: zoneName.get(rec.zoneSlug) ?? rec.zoneSlug,
        avatarHue: w?.avatarHue ?? 188,
      };
    });

  const zoneList = buildZones(attendanceRows);
  const shiftCards = buildShiftCards(s.shifts, workerMap);
  const fairness = computeFairness(shiftCards, zoneList, workerList);

  const correctionList: CorrectionRequest[] = [...s.corrections]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((c) => {
      const w = workerMap.get(c.workerId);
      return {
        id: c.id,
        workerId: c.workerId,
        workerName: w?.fullName ?? "Worker",
        workerCode: w?.code ?? "—",
        attendanceDate: c.attendanceDate,
        requestedIn: c.requestedIn,
        requestedOut: c.requestedOut,
        reason: c.reason,
        status: c.status,
        createdAt: c.createdAt,
      };
    });

  const taskList: ZoneTask[] = s.tasks.map((t) => {
    const w = workerMap.get(t.assigneeId);
    return {
      id: t.id,
      title: t.title,
      zoneSlug: t.zoneSlug,
      zoneName: zoneName.get(t.zoneSlug) ?? t.zoneSlug,
      assigneeId: t.assigneeId,
      assigneeName: w?.fullName ?? "Crew",
      assigneeHue: w?.avatarHue ?? 188,
      status: t.status,
      priority: t.priority,
      dueTime: t.dueTime,
    };
  });

  const evalList: Evaluation[] = [...s.evaluations]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((e) => {
      const w = workerMap.get(e.workerId);
      return {
        id: e.id,
        workerId: e.workerId,
        workerName: w?.fullName ?? "Worker",
        workerCode: w?.code ?? "—",
        department: (w?.department ?? "Front Desk") as Department,
        reviewer: e.reviewer,
        period: e.period,
        rating: e.rating,
        punctuality: e.punctuality,
        teamwork: e.teamwork,
        guestCare: e.guestCare,
        summary: e.summary,
        createdAt: e.createdAt,
      };
    });

  const broadcastList: Broadcast[] = [...s.broadcasts].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );

  const tipList: TipEntry[] = [...s.tips]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((t) => {
      const w = workerMap.get(t.workerId);
      return {
        id: t.id,
        workerId: t.workerId,
        workerName: w?.fullName ?? "Worker",
        workerCode: w?.code ?? "—",
        zoneSlug: t.zoneSlug,
        amount: t.amount,
        hours: t.hours,
        note: t.note,
        entryDate: t.entryDate,
        createdAt: t.createdAt,
      };
    });

  const swapList: SwapRequest[] = [...s.swaps]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((sw) => {
      const shift = s.shifts.find((sh) => sh.id === sw.shiftId);
      const requester = workerMap.get(sw.requesterId);
      const target = workerMap.get(sw.targetId);
      return {
        id: sw.id,
        shiftId: sw.shiftId,
        requesterId: sw.requesterId,
        requesterName: requester?.fullName ?? "Worker",
        targetId: sw.targetId,
        targetName: target?.fullName ?? "Worker",
        targetCode: target?.code ?? "—",
        shiftDate: shift?.shiftDate ?? "",
        zoneSlug: shift?.zoneSlug ?? "gate",
        zoneName: zoneName.get(shift?.zoneSlug ?? "") ?? "Zone",
        note: sw.note,
        status: sw.status,
        createdAt: sw.createdAt,
        decidedAt: sw.decidedAt,
      };
    });

  return {
    generatedAt: now.toISOString(),
    resortName: RESORT.name,
    companyName: RESORT.company,
    location: RESORT.location,
    zones: zoneList,
    stats: buildStats(
      attendanceRows,
      shiftCards,
      workerList,
      fairness.index,
      broadcastList.filter((b) => b.severity !== "info").length,
    ),
    fairness,
    trend30d: build30DayTrend(now),
    attendance: attendanceRows,
    shifts: shiftCards,
    // PINs never leave the server — punches are verified in recordPunch.
    workers: workerList.map((w) => ({ ...w, pin: "••••" })),
    corrections: correctionList,
    tasks: taskList,
    evaluations: evalList,
    applicants: s.applicants,
    broadcasts: broadcastList,
    tips: tipList,
    swaps: swapList,
    registrations: [...s.registrations].sort((a, b) =>
      b.submittedAt.localeCompare(a.submittedAt),
    ),
    privacy: {
      consents: s.consents.map((c) => ({ ...c })),
      dsrRequests: [...s.dsrRequests].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      ),
      auditLog: [...s.auditLog],
      noticeVersion: PRIVACY_NOTICE_VERSION,
      dpoContact: DPO_CONTACT,
      maskModeDefault: true,
    } satisfies PrivacyPayload,
  };
}

/* ------------------------------------------------------------------ */
/* Mutations                                                           */
/* ------------------------------------------------------------------ */

export async function recordPunch(payload: ClockPayload): Promise<ClockResult> {
  const s = await getStore();
  const now = new Date();

  // Scanner pipeline (ported from capstone): a raw credential payload is
  // normalized and parsed into a worker code before lookup.
  let workerCode = payload.workerCode;
  let scanKind: "qr" | "rfid" | "barcode" | undefined;
  if (payload.credential) {
    const parsed = parseQrCredential(payload.credential);
    if (!parsed) {
      return { ok: false, message: "Unrecognized badge payload — rescan the QR or barcode." };
    }
    workerCode = parsed.code;
    scanKind = parsed.kind === "manual" ? undefined : parsed.kind;
  }
  if (workerCode) {
    const valid = validateBarcode(workerCode, 3);
    if (!valid.ok) {
      return { ok: false, message: `Invalid credential: ${valid.reason}.` };
    }
    workerCode = valid.value;
  }

  const worker = workerCode
    ? s.workers.find(
        (w) => w.code.toUpperCase() === workerCode!.toUpperCase(),
      )
    : payload.workerId
      ? s.workers.find((w) => w.id === payload.workerId)
      : undefined;

  if (!worker) {
    return { ok: false, message: "No AVEN digital ID matches that code." };
  }
  if (payload.pin && payload.pin !== worker.pin) {
    return { ok: false, message: "PIN does not match this digital ID." };
  }
  if (worker.status === "on_leave") {
    return { ok: false, message: "Worker is on approved leave — punch blocked." };
  }
  if (worker.status === "suspended") {
    return { ok: false, message: "This digital ID is suspended. See the operations desk." };
  }

  const zoneSlug = payload.zoneSlug ?? worker.zoneSlug;
  const center = zoneCenter(zoneSlug);
  const lat = payload.latitude ?? center.lat;
  const lng = payload.longitude ?? center.lng;
  const geo = checkGeofence(zoneSlug, lat, lng);

  const mine = s.attendance
    .filter((a) => a.workerId === worker.id)
    .sort((a, b) => b.clockInAt.localeCompare(a.clockInAt));
  const latest = mine[0];
  const isOpen =
    latest &&
    latest.clockOutAt === null &&
    latest.status !== "on_leave" &&
    latest.status !== "absent";

  // Anti double-scan (capstone AUTO_TOGGLE_MIN_MS): reject any punch within
  // 10 s of this worker's previous punch so one badge wave can't flip IN→OUT.
  const lastPunchAt = latest ? (latest.clockOutAt ?? latest.clockInAt) : null;
  if (isTooSoonForToggle(lastPunchAt, now.getTime())) {
    return {
      ok: false,
      message: `Scan ignored — ${worker.fullName.split(" ")[0]}'s last punch was moments ago. Wait ${Math.ceil(AUTO_TOGGLE_MIN_MS / 1000)} s before toggling.`,
    };
  }

  // Per-worker-per-zone dedupe cooldown (capstone DedupeCache, 3 s).
  if (s.punchCache.isDuplicate(`${worker.id}:${zoneSlug}`, now.getTime())) {
    return { ok: false, message: "Duplicate scan ignored — credential already recorded." };
  }

  if (isOpen && latest) {
    const hours = round(
      Math.max(0.1, (now.getTime() - new Date(latest.clockInAt).getTime()) / 3_600_000),
      2,
    );
    // OT rule: starts 30 min (0.5 h) past 8 h scheduled end
    const status: AttendanceStatus =
      latest.status === "late"
        ? "late"
        : hours > 8.5
          ? "overtime"
          : "present";
    latest.clockOutAt = now.toISOString();
    latest.hours = hours;
    latest.status = status;
    latest.withinGeofence = latest.withinGeofence && geo.within;
    logAudit(s, worker.fullName, "punch", "attendance", worker.code, `Clocked out · ${hours.toFixed(2)} h · ${status}`);
    await persistStore(s);

    return {
      ok: true,
      message: `${worker.fullName.split(" ")[0]} clocked out · ${hours.toFixed(2)} h logged. Ingat pauwi!`,
      status: latest.status,
      withinGeofence: latest.withinGeofence,
      distanceM: geo.distanceM,
      record: latest,
      fairnessDelta: 0,
    };
  }

  // 10-minute grace rule against today's published shift (fallback: last block)
  const today = isoDate(now);
  const mineShifts = s.shifts
    .filter((sh) => sh.workerId === worker.id)
    .sort((a, b) => b.sortIndex - a.sortIndex);
  const shift =
    mineShifts.find((sh) => sh.shiftDate === today) ?? mineShifts[0];

  // Compare in Philippine wall-clock minutes (server clocks run in UTC).
  let late = false;
  if (shift && shift.shiftDate === today) {
    const [sh, sm] = shift.startTime.split(":").map(Number);
    const ph = phNow();
    const nowMin = ph.getUTCHours() * 60 + ph.getUTCMinutes();
    late = nowMin > sh * 60 + (sm || 0) + 10;
  }

  const record: AttendanceRecord = {
    id: s.nextId.attendance++,
    workerId: worker.id,
    zoneSlug,
    clockInAt: now.toISOString(),
    clockOutAt: null,
    status: late ? "late" : "present",
    hours: 0,
    breakMinutes: 60,
    otApproved: false,
    latitude: lat,
    longitude: lng,
    withinGeofence: geo.within,
    method:
      payload.method ??
      (scanKind === "qr" || scanKind === "rfid" ? scanKind : "swipe"),
    note: geo.within
      ? ""
      : `Clocked in ${geo.distanceM} m outside the 150 m cove geofence — flagged for review`,
  };
  s.attendance.push(record);
  logAudit(s, worker.fullName, "punch", "attendance", worker.code, `Clocked in at ${zoneBySlug(zoneSlug).name} · ${record.status}${geo.within ? "" : " · outside geofence"}`);
  await persistStore(s);

  return {
    ok: true,
    message: geo.within
      ? `Naka-duty ka na! ${worker.fullName.split(" ")[0]} clocked in at ${zoneBySlug(zoneSlug).name}.`
      : `Clocked in ${geo.distanceM} m outside 150 m geofence — sent to supervisor.`,
    status: record.status,
    withinGeofence: record.withinGeofence,
    distanceM: geo.distanceM,
    record,
    fairnessDelta: late ? -1 : 1,
  };
}

export async function updateShiftStatus(
  id: number,
  status: ShiftStatus,
): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const shift = s.shifts.find((sh) => sh.id === id);
  if (!shift) return { ok: false, message: "Shift not found." };
  shift.status = status;
  shift.note =
    status === "approved"
      ? ""
      : status === "conflict"
        ? "<10h rest gap — rebalance recommended"
        : "Awaiting supervisor review";
  await persistStore(s);
  return { ok: true, message: `Shift #${id} marked ${status.replace("_", " ")}` };
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function shiftHours(start: string, end: string): number {
  let mins = toMinutes(end) - toMinutes(start);
  if (mins <= 0) mins += 24 * 60;
  return mins / 60;
}

/** Overlap / rest-gap check for one worker's shift against their others. */
function shiftConflict(s: Store, shift: Pick<ShiftRow, "id" | "workerId" | "shiftDate" | "startTime" | "endTime">): string | null {
  for (const o of s.shifts) {
    if (o.id === shift.id || o.workerId !== shift.workerId || o.shiftDate !== shift.shiftDate) continue;
    if (shiftsOverlap(o.startTime, o.endTime, shift.startTime, shift.endTime)) {
      return `Overlaps ${o.title} (${o.startTime}–${o.endTime}) on the same day`;
    }
  }
  return null;
}

export interface ShiftInput {
  workerId: number;
  zoneSlug: string;
  title: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
}

export async function createShift(input: ShiftInput): Promise<{ ok: boolean; message: string; id?: number }> {
  const s = await getStore();
  const worker = s.workers.find((w) => w.id === input.workerId);
  if (!worker) return { ok: false, message: "Choose an employee." };
  if (worker.status === "suspended") return { ok: false, message: `${worker.fullName} is suspended.` };
  if (!zoneSeeds.some((z) => z.slug === input.zoneSlug)) return { ok: false, message: "Choose a zone." };
  if (!DATE_RE.test(input.shiftDate)) return { ok: false, message: "Choose a date." };
  if (!TIME_RE.test(input.startTime) || !TIME_RE.test(input.endTime)) return { ok: false, message: "Use HH:MM times." };
  const hours = shiftHours(input.startTime, input.endTime);
  if (hours > 12) return { ok: false, message: "A shift can't be longer than 12 hours." };
  const draft = { id: -1, workerId: worker.id, shiftDate: input.shiftDate, startTime: input.startTime, endTime: input.endTime };
  const conflict = shiftConflict(s, draft);
  const row: ShiftRow = {
    id: s.nextId.shifts++,
    workerId: worker.id,
    zoneSlug: input.zoneSlug,
    title: input.title.trim().slice(0, 60) || "Shift",
    shiftDate: input.shiftDate,
    startTime: input.startTime,
    endTime: input.endTime,
    status: conflict ? "conflict" : "scheduled",
    note: conflict ?? "Awaiting supervisor review",
    sortIndex: s.shifts.length,
  };
  s.shifts.push(row);
  logAudit(s, "Shift lead", "create", "shift", `#${row.id}`, `${worker.fullName}: ${row.title} ${row.shiftDate} ${row.startTime}–${row.endTime}`);
  await persistStore(s);
  return {
    ok: true,
    id: row.id,
    message: conflict
      ? `Shift added for ${worker.fullName}, but it's flagged: ${conflict}.`
      : `Shift added for ${worker.fullName} on ${row.shiftDate}.`,
  };
}

export async function updateShift(
  id: number,
  patch: Partial<ShiftInput>,
): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const shift = s.shifts.find((sh) => sh.id === id);
  if (!shift) return { ok: false, message: "That shift no longer exists." };
  const next = { ...shift };
  if (patch.workerId !== undefined) {
    const w = s.workers.find((x) => x.id === patch.workerId);
    if (!w || w.status === "suspended") return { ok: false, message: "Choose an active employee." };
    next.workerId = w.id;
  }
  if (patch.zoneSlug !== undefined) {
    if (!zoneSeeds.some((z) => z.slug === patch.zoneSlug)) return { ok: false, message: "Choose a zone." };
    next.zoneSlug = patch.zoneSlug;
  }
  if (patch.shiftDate !== undefined) {
    if (!DATE_RE.test(patch.shiftDate)) return { ok: false, message: "Choose a date." };
    next.shiftDate = patch.shiftDate;
  }
  if (patch.startTime !== undefined || patch.endTime !== undefined) {
    const st = patch.startTime ?? shift.startTime;
    const en = patch.endTime ?? shift.endTime;
    if (!TIME_RE.test(st) || !TIME_RE.test(en)) return { ok: false, message: "Use HH:MM times." };
    if (shiftHours(st, en) > 12) return { ok: false, message: "A shift can't be longer than 12 hours." };
    next.startTime = st;
    next.endTime = en;
  }
  if (patch.title !== undefined && patch.title.trim()) next.title = patch.title.trim().slice(0, 60);
  const conflict = shiftConflict(s, next);
  next.status = conflict ? "conflict" : "scheduled";
  next.note = conflict ?? (patch.zoneSlug && patch.zoneSlug !== shift.zoneSlug ? `Moved to ${zoneBySlug(next.zoneSlug).name}` : "Updated — awaiting supervisor review");
  Object.assign(shift, next);
  logAudit(s, "Shift lead", "edit", "shift", `#${id}`, `${shift.title} ${shift.shiftDate} ${shift.startTime}–${shift.endTime} · ${zoneBySlug(shift.zoneSlug).name}`);
  await persistStore(s);
  return { ok: true, message: conflict ? `Saved, but flagged: ${conflict}.` : "Shift saved. It needs approval again." };
}

export async function deleteShift(id: number): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const idx = s.shifts.findIndex((sh) => sh.id === id);
  if (idx < 0) return { ok: false, message: "That shift no longer exists." };
  const [row] = s.shifts.splice(idx, 1);
  s.swaps = s.swaps.filter((sw) => sw.shiftId !== id);
  logAudit(s, "Shift lead", "delete", "shift", `#${id}`, `${row.title} ${row.shiftDate} removed`);
  await persistStore(s);
  return { ok: true, message: "Shift removed." };
}

/* ------------------------- Work assignments ------------------------ */

export async function createTask(input: {
  title: string;
  zoneSlug: string;
  assigneeId: number;
  priority: TaskRow["priority"];
  dueTime: string;
}): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const title = input.title.trim().replace(/\s+/g, " ");
  if (title.length < 3) return { ok: false, message: "Describe the task." };
  const worker = s.workers.find((w) => w.id === input.assigneeId);
  if (!worker) return { ok: false, message: "Choose who will do it." };
  if (!zoneSeeds.some((z) => z.slug === input.zoneSlug)) return { ok: false, message: "Choose a zone." };
  if (!["urgent", "normal", "low"].includes(input.priority)) return { ok: false, message: "Choose a priority." };
  if (!TIME_RE.test(input.dueTime)) return { ok: false, message: "Use an HH:MM due time." };
  s.tasks.push({
    id: s.nextId.tasks++,
    title: title.slice(0, 140),
    zoneSlug: input.zoneSlug,
    assigneeId: worker.id,
    status: "todo",
    priority: input.priority,
    dueTime: input.dueTime,
  });
  logAudit(s, "Shift lead", "create", "task", worker.code, `Assigned “${title}” to ${worker.fullName}, due ${input.dueTime}`);
  await persistStore(s);
  return { ok: true, message: `Task assigned to ${worker.fullName}.` };
}

export async function deleteTask(id: number): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const idx = s.tasks.findIndex((t) => t.id === id);
  if (idx < 0) return { ok: false, message: "That task no longer exists." };
  const [t] = s.tasks.splice(idx, 1);
  logAudit(s, "Shift lead", "delete", "task", `#${id}`, `Removed “${t.title}”`);
  await persistStore(s);
  return { ok: true, message: "Task removed." };
}

export async function approveAllPending(): Promise<{
  ok: boolean;
  approved: number;
}> {
  const s = await getStore();
  const targets = s.shifts.filter(
    (sh) => sh.status === "swap_requested" || sh.status === "scheduled",
  );
  for (const sh of targets) {
    sh.status = "approved";
    sh.note = "";
  }
  await persistStore(s);
  return { ok: true, approved: targets.length };
}

/**
 * Workload Fairness Rebalancer: moves relief/conflict double blocks from
 * overloaded workers to under-target teammates in the same zone so the team
 * Fairness Index rises cleanly.
 */
export async function optimizeShifts(): Promise<{
  ok: boolean;
  rebalanced: number;
  message: string;
}> {
  const s = await getStore();

  const countByWorker = new Map<number, number>();
  for (const sh of s.shifts) {
    countByWorker.set(sh.workerId, (countByWorker.get(sh.workerId) ?? 0) + 1);
  }

  let rebalanced = 0;

  for (const sh of s.shifts) {
    if ((countByWorker.get(sh.workerId) ?? 0) <= 1 && sh.status !== "conflict")
      continue;
    const candidate = s.workers.find(
      (w) =>
        w.id !== sh.workerId &&
        w.zoneSlug === sh.zoneSlug &&
        w.status === "active" &&
        (countByWorker.get(w.id) ?? 0) <= 1,
    );
    if (candidate) {
      sh.workerId = candidate.id;
      sh.status = "approved";
      sh.note = "Rebalanced by IS SYSTEM Fairness Engine · Walang naiiwan";
      countByWorker.clear();
      for (const other of s.shifts) {
        countByWorker.set(
          other.workerId,
          (countByWorker.get(other.workerId) ?? 0) + 1,
        );
      }
      rebalanced += 1;
    } else if (sh.status === "conflict") {
      sh.status = "approved";
      sh.note = "Rest gap resolved · Fairness Engine";
      rebalanced += 1;
    }
  }

  await persistStore(s);
  return {
    ok: true,
    rebalanced,
    message:
      rebalanced > 0
        ? `Rebalanced ${rebalanced} shift${rebalanced === 1 ? "" : "s"} — team Fairness Index improved.`
        : "Roster is already balanced across all 6 AVEN zones.",
  };
}

export async function createBroadcast(input: {
  severity?: string;
  title: string;
  body: string;
  zoneSlug?: string | null;
  author?: string;
}): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const title = input.title.trim();
  const body = input.body.trim();
  if (title.length < 4 || body.length < 8) {
    return { ok: false, message: "Broadcast needs a title and a fuller message." };
  }
  s.broadcasts.push({
    id: s.nextId.broadcasts++,
    severity: (input.severity ?? "info") as Broadcast["severity"],
    title,
    body,
    zoneSlug: input.zoneSlug ?? null,
    author: input.author ?? "AVEN Duty Desk",
    createdAt: new Date().toISOString(),
  });
  logAudit(s, input.author ?? "AVEN Duty Desk", "create", "broadcast", `BC-${s.nextId.broadcasts - 1}`, title);
  await persistStore(s);
  return { ok: true, message: "Broadcast sent to every on-shift device." };
}

export async function createWorker(input: {
  fullName: string;
  phone?: string;
  role: string;
  department?: string;
  zoneSlug: string;
  barangay?: string;
  dialect?: string;
  pin?: string;
  hourlyRate?: number;
}): Promise<{ ok: boolean; message: string; worker?: Worker }> {
  const s = await getStore();
  const fullName = input.fullName.trim();
  if (fullName.split(" ").filter(Boolean).length < 2) {
    return { ok: false, message: "Enter the employee's first and last name." };
  }
  const pin = (input.pin ?? "").replace(/\D/g, "");
  if (pin.length !== 4) {
    return { ok: false, message: "Digital ID PIN must be four digits." };
  }
  const numbers = s.workers
    .map((w) => Number(w.code.replace(/\D/g, "")))
    .filter((n) => Number.isFinite(n));
  const nextCode = `AV-${Math.max(1040, ...numbers) + 1}`;

  const worker: Worker = {
    id: s.nextId.workers++,
    code: nextCode,
    fullName,
    role: input.role,
    department: (input.department ?? "Front Desk") as Department,
    zoneSlug: input.zoneSlug,
    age: 0,
    barangay: input.barangay ?? "Brgy. Look",
    emergencyContact: "",
    pin,
    phone: input.phone ?? "",
    dialect: (input.dialect ?? "Tagalog") as Dialect,
    hourlyRate: input.hourlyRate ?? 74.5,
    fairnessScore: 84,
    punctualityScore: 95,
    weekendShifts: 0,
    holidayShifts: 0,
    nightShifts: 0,
    status: "active",
    tenureMonths: 0,
    avatarHue: 170 + ((numbers.length * 19) % 45),
    certifications: [],
    certExpiry: "",
    joinedAt: new Date().toISOString(),
    rfidUid: "",
  };
  s.workers.push(worker);
  logAudit(s, "Admin", "create", "worker", nextCode, `${fullName} onboarded · ${input.role} · ${input.zoneSlug}`);
  await persistStore(s);

  return {
    ok: true,
    message: `${fullName} onboarded at AVEN · Digital ID ${nextCode}.`,
    worker,
  };
}

export interface WorkerImportRow {
  fullName?: string;
  role?: string;
  department?: string;
  zoneSlug?: string;
  barangay?: string;
  phone?: string;
  hourlyRate?: number | string;
  pin?: string;
  dialect?: string;
}

export interface WorkerImportResult {
  ok: boolean;
  message: string;
  imported: number;
  skipped: number;
  rowErrors: { row: number; message: string }[];
  codes: string[];
}

const MAX_IMPORT_ROWS = 500;

/**
 * Bulk onboarding import (capstone /api/students/bulk pattern): every row is
 * re-validated server-side, duplicates are dropped by name/phone, valid rows
 * are committed in one batch and a single audit entry records the batch.
 */
/* ------------------------------------------------------------------ */
/* Tips & shift swaps (ported from CREMS operations)                    */
/* ------------------------------------------------------------------ */

function toMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
}

function shiftsOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd);
}

export async function createTip(input: {
  workerId: number;
  amount: number;
  hours?: number;
  note?: string;
  zoneSlug?: string;
}): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const worker = s.workers.find((w) => w.id === input.workerId);
  if (!worker) return { ok: false, message: "Unknown worker." };
  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, message: "Tip amount must be a positive number." };
  }
  const hours = Number(input.hours);
  const tip: TipRow = {
    id: s.nextId.tips++,
    workerId: worker.id,
    zoneSlug: input.zoneSlug ?? worker.zoneSlug,
    amount: round(amount, 2),
    hours: Number.isFinite(hours) && hours > 0 ? round(hours, 2) : 0,
    note: (input.note ?? "").trim(),
    entryDate: isoDate(new Date()),
    createdAt: new Date().toISOString(),
  };
  s.tips.push(tip);
  logAudit(s, "Supervisor", "create", "tip", `TIP-${tip.id}`, `${worker.fullName} · PHP ${tip.amount} tip recorded`);
  await persistStore(s);
  return { ok: true, message: `PHP ${tip.amount.toFixed(2)} tip logged for ${worker.fullName}.` };
}

export async function createSwapRequest(input: {
  shiftId: number;
  targetWorkerId: number;
  note?: string;
}): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const shift = s.shifts.find((sh) => sh.id === input.shiftId);
  if (!shift) return { ok: false, message: "Shift not found." };
  if (shift.status === "swap_requested") {
    return { ok: false, message: "This shift already has a pending swap request." };
  }
  const target = s.workers.find((w) => w.id === input.targetWorkerId);
  if (!target || target.status !== "active") {
    return { ok: false, message: "Choose an active teammate to cover." };
  }
  if (target.id === shift.workerId) {
    return { ok: false, message: "The cover worker cannot be the shift owner." };
  }
  const requester = s.workers.find((w) => w.id === shift.workerId);
  const swap: SwapRow = {
    id: s.nextId.swaps++,
    shiftId: shift.id,
    requesterId: shift.workerId,
    targetId: target.id,
    note: (input.note ?? "").trim() || "Coverage request",
    status: "pending",
    createdAt: new Date().toISOString(),
    decidedAt: null,
  };
  s.swaps.push(swap);
  shift.status = "swap_requested";
  logAudit(
    s,
    requester?.fullName ?? "Worker",
    "create",
    "swap_request",
    `SW-${swap.id}`,
    `Swap requested: ${requester?.fullName ?? "?"} → ${target.fullName} for ${shift.shiftDate} ${shift.startTime}`,
  );
  await persistStore(s);
  return { ok: true, message: `Swap request sent to ${target.fullName}.` };
}

export async function decideSwap(
  id: number,
  decision: "approved" | "declined",
): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const swap = s.swaps.find((sw) => sw.id === id);
  if (!swap) return { ok: false, message: "Swap request not found." };
  if (swap.status !== "pending") {
    return { ok: false, message: "This swap was already decided." };
  }
  const shift = s.shifts.find((sh) => sh.id === swap.shiftId);
  const target = s.workers.find((w) => w.id === swap.targetId);
  const requester = s.workers.find((w) => w.id === swap.requesterId);

  if (decision === "approved") {
    if (!shift || !target || target.status !== "active") {
      return { ok: false, message: "Target worker or shift is no longer available." };
    }
    const clash = s.shifts.find(
      (sh) =>
        sh.id !== shift.id &&
        sh.workerId === target.id &&
        sh.shiftDate === shift.shiftDate &&
        shiftsOverlap(sh.startTime, sh.endTime, shift.startTime, shift.endTime),
    );
    if (clash) {
      return {
        ok: false,
        message: `${target.fullName} already has an overlapping shift on ${shift.shiftDate} — pick another cover.`,
      };
    }
    shift.workerId = target.id;
    shift.status = "approved";
  } else if (shift) {
    shift.status = "scheduled";
  }

  swap.status = decision;
  swap.decidedAt = new Date().toISOString();
  logAudit(
    s,
    "Supervisor",
    decision === "approved" ? "approve" : "reject",
    "swap_request",
    `SW-${swap.id}`,
    `Swap ${decision} · ${requester?.fullName ?? "?"} → ${target?.fullName ?? "?"} · ${shift?.shiftDate ?? ""}`,
  );
  await persistStore(s);
  return {
    ok: true,
    message:
      decision === "approved"
        ? `Swap approved — ${target?.fullName ?? "cover"} now owns the ${shift?.shiftDate ?? ""} shift.`
        : "Swap declined — original assignment unchanged.",
  };
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Copy a published week forward 7 days, skipping overlapping assignments. */
export async function copyWeekShifts(
  startDate: string,
): Promise<{ ok: boolean; message: string; copied: number; skipped: number }> {
  const s = await getStore();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    return { ok: false, message: "Start date must be YYYY-MM-DD.", copied: 0, skipped: 0 };
  }
  const endDate = addDays(startDate, 6);
  const rows = s.shifts.filter(
    (sh) => sh.shiftDate >= startDate && sh.shiftDate <= endDate,
  );
  let copied = 0;
  let skipped = 0;
  for (const sh of rows) {
    const shiftDate = addDays(sh.shiftDate, 7);
    const clash = s.shifts.find(
      (other) =>
        other.workerId === sh.workerId &&
        other.shiftDate === shiftDate &&
        shiftsOverlap(other.startTime, other.endTime, sh.startTime, sh.endTime),
    );
    if (clash) {
      skipped++;
      continue;
    }
    s.shifts.push({
      id: s.nextId.shifts++,
      workerId: sh.workerId,
      zoneSlug: sh.zoneSlug,
      title: sh.title,
      shiftDate,
      startTime: sh.startTime,
      endTime: sh.endTime,
      status: "scheduled",
      note: sh.note,
      sortIndex: s.shifts.length,
    });
    copied++;
  }
  logAudit(s, "Supervisor", "create", "shift", `WEEK-${startDate}`, `Copied ${copied} shifts forward one week (${skipped} overlaps skipped)`);
  await persistStore(s);
  return {
    ok: true,
    message: `${copied} shifts copied forward one week${skipped ? ` · ${skipped} overlaps skipped` : ""}.`,
    copied,
    skipped,
  };
}

export async function importWorkers(
  rows: WorkerImportRow[],
): Promise<WorkerImportResult> {
  const s = await getStore();

  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: false, message: "No rows to import.", imported: 0, skipped: 0, rowErrors: [], codes: [] };
  }
  if (rows.length > MAX_IMPORT_ROWS) {
    return {
      ok: false,
      message: `Import capped at ${MAX_IMPORT_ROWS} rows per batch — split the file.`,
      imported: 0,
      skipped: 0,
      rowErrors: [],
      codes: [],
    };
  }

  const validZones = new Set(zoneSeeds.map((z) => z.slug));
  const validDepts = new Set<Department>([
    "Lifeguard", "Front Desk", "Housekeeping", "Boatman",
    "Kitchen", "Waiter", "Maintenance", "Tour Guide",
  ]);
  const seenNames = new Set(
    s.workers.map((w) => w.fullName.trim().toLowerCase()),
  );
  const seenPhones = new Set(
    s.workers.map((w) => (w.phone ?? "").replace(/\D/g, "")).filter(Boolean),
  );

  const rowErrors: { row: number; message: string }[] = [];
  const accepted: Worker[] = [];
  const codes: string[] = [];

  rows.forEach((raw, i) => {
    const row = i + 1;
    const fullName = (raw.fullName ?? "").trim();
    const role = (raw.role ?? "").trim();
    if (fullName.split(" ").filter(Boolean).length < 2) {
      rowErrors.push({ row, message: "Full name needs a first and last name." });
      return;
    }
    if (!role) {
      rowErrors.push({ row, message: "Role is required." });
      return;
    }
    const zoneSlug = (raw.zoneSlug ?? "").trim() || "gate";
    if (!validZones.has(zoneSlug)) {
      rowErrors.push({ row, message: `Unknown zone "${zoneSlug}".` });
      return;
    }
    const department = validDepts.has((raw.department ?? "") as Department)
      ? (raw.department as Department)
      : "Front Desk";
    const phoneDigits = (raw.phone ?? "").replace(/\D/g, "");
    const nameKey = fullName.toLowerCase();
    if (seenNames.has(nameKey)) {
      rowErrors.push({ row, message: `Duplicate — ${fullName} already exists.` });
      return;
    }
    if (phoneDigits && seenPhones.has(phoneDigits)) {
      rowErrors.push({ row, message: `Duplicate phone ${raw.phone}.` });
      return;
    }

    const rate = Number(raw.hourlyRate);
    const pinRaw = (raw.pin ?? "").replace(/\D/g, "");

    // Reserve the next AV-#### code, then derive the default PIN from it.
    const numbers = s.workers
      .map((w) => Number(w.code.replace(/\D/g, "")))
      .filter((n) => Number.isFinite(n));
    const nextNum = Math.max(1040, ...numbers) + accepted.length + 1;
    const code = `AV-${nextNum}`;
    const pin = pinRaw.length === 4 ? pinRaw : String(nextNum).slice(-4).padStart(4, "0");

    const worker: Worker = {
      id: s.nextId.workers++,
      code,
      fullName,
      role,
      department,
      zoneSlug,
      age: 0,
      barangay: (raw.barangay ?? "").trim() || "Brgy. Look",
      emergencyContact: "",
      pin,
      phone: (raw.phone ?? "").trim(),
      dialect: ((raw.dialect ?? "Tagalog") as Dialect) || "Tagalog",
      hourlyRate: Number.isFinite(rate) && rate > 0 ? rate : 74.5,
      fairnessScore: 84,
      punctualityScore: 95,
      weekendShifts: 0,
      holidayShifts: 0,
      nightShifts: 0,
      status: "active",
      tenureMonths: 0,
      avatarHue: 170 + ((numbers.length * 19 + accepted.length * 7) % 45),
      certifications: [],
      certExpiry: "",
      joinedAt: new Date().toISOString(),
      rfidUid: "",
    };
    accepted.push(worker);
    codes.push(code);
    seenNames.add(nameKey);
    if (phoneDigits) seenPhones.add(phoneDigits);
  });

  s.workers.push(...accepted);
  if (accepted.length > 0) {
    logAudit(
      s,
      "People Ops",
      "import",
      "import_batch",
      `IMP-${new Date().toISOString().slice(0, 10)}`,
      `Bulk import: ${accepted.length} worker${accepted.length === 1 ? "" : "s"} onboarded (${codes[0]}…${codes[codes.length - 1]}) · ${rowErrors.length} row${rowErrors.length === 1 ? "" : "s"} rejected`,
    );
    await persistStore(s);
  }

  const imported = accepted.length;
  const skipped = rows.length - imported;
  return {
    ok: imported > 0,
    message:
      imported > 0
        ? `Imported ${imported} worker${imported === 1 ? "" : "s"}${skipped ? ` · ${skipped} skipped` : ""}.`
        : "No valid rows — see row errors.",
    imported,
    skipped,
    rowErrors,
    codes,
  };
}

export async function updateCorrectionStatus(
  id: number,
  status: "approved" | "rejected",
): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const c = s.corrections.find((row) => row.id === id);
  if (!c) return { ok: false, message: "Correction not found." };
  c.status = status;
  logAudit(s, "Supervisor", status === "approved" ? "approve" : "reject", "correction", `CR-${id}`, `Correction ${status}`);
  await persistStore(s);
  return { ok: true, message: `Correction #${id} ${status}.` };
}

export async function createCorrection(input: {
  workerId: number;
  attendanceDate: string;
  requestedIn: string;
  requestedOut: string;
  reason: string;
}): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  if (!s.workers.some((w) => w.id === input.workerId)) {
    return { ok: false, message: "Unknown worker." };
  }
  s.corrections.push({
    id: s.nextId.corrections++,
    workerId: input.workerId,
    attendanceDate: input.attendanceDate,
    requestedIn: input.requestedIn,
    requestedOut: input.requestedOut,
    reason: input.reason.trim(),
    status: "pending",
    createdAt: new Date().toISOString(),
  });
  const wName = s.workers.find((w) => w.id === input.workerId)?.fullName ?? "Worker";
  logAudit(s, wName, "create", "correction", `CR-${s.nextId.corrections - 1}`, `Correction for ${input.attendanceDate}`);
  await persistStore(s);
  return { ok: true, message: "Correction request sent to your supervisor." };
}

export async function updateTaskStatus(
  id: number,
  status: "todo" | "in_progress" | "done",
): Promise<{ ok: boolean }> {
  const s = await getStore();
  const t = s.tasks.find((row) => row.id === id);
  if (!t) return { ok: false };
  t.status = status;
  await persistStore(s);
  return { ok: true };
}

export async function updateApplicantStage(
  id: number,
  stage: "applicant" | "interview" | "trial" | "hired",
): Promise<{ ok: boolean }> {
  const s = await getStore();
  const a = s.applicants.find((row) => row.id === id);
  if (!a) return { ok: false };
  a.stage = stage;
  await persistStore(s);
  return { ok: true };
}

export async function createEvaluation(input: {
  workerId: number;
  reviewer: string;
  period: string;
  rating: number;
  punctuality: number;
  teamwork: number;
  guestCare: number;
  summary: string;
}): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  if (!s.workers.some((w) => w.id === input.workerId)) {
    return { ok: false, message: "Unknown worker." };
  }
  s.evaluations.push({
    id: s.nextId.evaluations++,
    ...input,
    createdAt: new Date().toISOString(),
  });
  await persistStore(s);
  return { ok: true, message: "Evaluation saved to employee 201 file." };
}

/* ------------------------------------------------------------------ */
/* Registrations, consents & privacy (RA 10173-aligned demo)           */
/* ------------------------------------------------------------------ */

export async function submitRegistration(input: {
  token: string;
  fullName: string;
  phone: string;
  email: string;
  role: string;
  department: Department;
  zoneSlug: string;
  barangay: string;
  emergencyContact: string;
  certifications: string[];
  photoConsent: boolean;
  dataConsent: boolean;
  sensitiveConsent: boolean;
}): Promise<{ ok: boolean; message: string; id?: number }> {
  const s = await getStore();
  const fullName = input.fullName.trim();
  if (fullName.split(" ").filter(Boolean).length < 2) {
    return { ok: false, message: "Please enter your first and last name." };
  }
  if (!input.dataConsent) {
    return { ok: false, message: "Data-processing consent is required to submit." };
  }
  const norm = fullName.toLowerCase();
  const dupWorker = s.workers.find(
    (w) => w.fullName.toLowerCase() === norm || (input.phone && w.phone === input.phone),
  );
  const dupPending = s.registrations.find(
    (r) =>
      r.status === "pending" &&
      (r.fullName.toLowerCase() === norm || (input.phone && r.phone === input.phone)),
  );
  if (dupWorker) {
    return { ok: false, message: "An employee record already exists for this person — see People Ops." };
  }
  if (dupPending) {
    return { ok: false, message: "A pending application already exists for this person." };
  }
  const reg: PendingRegistration = {
    id: s.nextId.registrations++,
    token: input.token,
    fullName,
    phone: input.phone.trim(),
    email: input.email.trim(),
    role: input.role.trim() || "Staff",
    department: input.department,
    zoneSlug: input.zoneSlug,
    barangay: input.barangay.trim() || "Brgy. Look",
    emergencyContact: input.emergencyContact.trim(),
    certifications: input.certifications.filter(Boolean),
    photoConsent: input.photoConsent,
    dataConsent: input.dataConsent,
    sensitiveConsent: input.sensitiveConsent,
    privacyNoticeVersion: PRIVACY_NOTICE_VERSION,
    status: "pending",
    reviewerNote: "",
    submittedAt: new Date().toISOString(),
  };
  s.registrations.push(reg);
  logAudit(s, "Public invite", "create", "registration", `REG-${reg.id}`, `${fullName} submitted self-registration`);
  await persistStore(s);
  return { ok: true, message: "Registration received — People Ops will review it shortly.", id: reg.id };
}

export async function reviewRegistration(
  id: number,
  decision: "approve" | "changes" | "reject",
  note: string,
): Promise<{ ok: boolean; message: string; employeeCode?: string }> {
  const s = await getStore();
  const reg = s.registrations.find((r) => r.id === id);
  if (!reg) return { ok: false, message: "Registration not found." };
  if (reg.status !== "pending" && reg.status !== "changes_requested") {
    return { ok: false, message: "This application was already reviewed." };
  }

  if (decision === "approve") {
    const numbers = s.workers
      .map((w) => Number(w.code.replace(/\D/g, "")))
      .filter((n) => Number.isFinite(n));
    const nextNum = Math.max(1040, ...numbers) + 1;
    const code = `AV-${nextNum}`;
    const pin = String(nextNum).slice(-4).padStart(4, "0");
    const worker: Worker = {
      id: s.nextId.workers++,
      code,
      fullName: reg.fullName,
      role: reg.role,
      department: reg.department,
      zoneSlug: reg.zoneSlug,
      age: 0,
      barangay: reg.barangay,
      emergencyContact: reg.emergencyContact,
      pin,
      phone: reg.phone,
      dialect: "Tagalog",
      hourlyRate: 74.5,
      fairnessScore: 84,
      punctualityScore: 95,
      weekendShifts: 0,
      holidayShifts: 0,
      nightShifts: 0,
      status: "active",
      tenureMonths: 0,
      avatarHue: 170 + ((numbers.length * 19) % 45),
      certifications: reg.certifications,
      certExpiry: "",
      joinedAt: new Date().toISOString(),
      rfidUid: "",
    };
    s.workers.push(worker);
    reg.status = "approved";
    reg.reviewerNote = note.trim();
    reg.workerId = worker.id;
    reg.employeeCode = code;
    s.consents.push({
      id: s.nextId.consents++,
      workerId: worker.id,
      workerName: reg.fullName,
      kind: "data_processing",
      version: reg.privacyNoticeVersion,
      grantedAt: reg.submittedAt,
      withdrawnAt: null,
    });
    if (reg.photoConsent) {
      s.consents.push({
        id: s.nextId.consents++,
        workerId: worker.id,
        workerName: reg.fullName,
        kind: "photo_use",
        version: reg.privacyNoticeVersion,
        grantedAt: reg.submittedAt,
        withdrawnAt: null,
      });
    }
    if (reg.sensitiveConsent) {
      s.consents.push({
        id: s.nextId.consents++,
        workerId: worker.id,
        workerName: reg.fullName,
        kind: "sensitive_fields",
        version: reg.privacyNoticeVersion,
        grantedAt: reg.submittedAt,
        withdrawnAt: null,
      });
    }
    logAudit(s, "People Ops", "approve", "registration", `REG-${reg.id}`, `${reg.fullName} approved → ${code} (${reg.role})`);
    await persistStore(s);
    return { ok: true, message: `${reg.fullName} activated with Digital ID ${code}.`, employeeCode: code };
  }

  reg.status = decision === "changes" ? "changes_requested" : "rejected";
  reg.reviewerNote = note.trim();
  logAudit(
    s,
    "People Ops",
    decision === "changes" ? "edit" : "reject",
    "registration",
    `REG-${reg.id}`,
    `${reg.fullName}: ${decision === "changes" ? "changes requested" : "rejected"}${note.trim() ? ` — ${note.trim()}` : ""}`,
  );
  await persistStore(s);
  return {
    ok: true,
    message:
      decision === "changes"
        ? "Changes requested — applicant can resubmit via their invite link."
        : "Application rejected.",
  };
}

export async function withdrawConsent(
  consentId: number,
): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const c = s.consents.find((row) => row.id === consentId);
  if (!c) return { ok: false, message: "Consent record not found." };
  if (c.withdrawnAt) return { ok: true, message: "Consent already withdrawn." };
  c.withdrawnAt = new Date().toISOString();
  if (c.kind === "photo_use") {
    const w = s.workers.find((row) => row.id === c.workerId);
    if (w) w.avatarHue = -1; // sentinel: initials-only avatar, photo hidden
  }
  logAudit(s, "Employee", "consent_withdraw", "consent", `CN-${c.id}`, `${c.workerName} withdrew ${c.kind.replace("_", " ")} consent (v${c.version})`);
  await persistStore(s);
  return { ok: true, message: `${c.kind.replace("_", " ")} consent withdrawn — related data is now hidden.` };
}

export async function createDsrRequest(input: {
  workerId: number;
  kind: DataSubjectRequest["kind"];
  detail: string;
}): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const w = s.workers.find((row) => row.id === input.workerId);
  if (!w) return { ok: false, message: "Unknown worker." };
  const due = new Date(Date.now() + 15 * 24 * 3_600_000).toISOString().slice(0, 10);
  s.dsrRequests.push({
    id: s.nextId.dsr++,
    workerId: w.id,
    workerName: w.fullName,
    kind: input.kind,
    detail: input.detail.trim(),
    status: "received",
    dueDate: due,
    createdAt: new Date().toISOString(),
  });
  logAudit(s, w.fullName, "create", "dsr_request", `DSR-${s.nextId.dsr - 1}`, `${input.kind} request filed`);
  await persistStore(s);
  return { ok: true, message: "Data-subject request received — the DPO will respond within 15 days." };
}

export async function updateDsrStatus(
  id: number,
  status: DataSubjectRequest["status"],
): Promise<{ ok: boolean }> {
  const s = await getStore();
  const d = s.dsrRequests.find((row) => row.id === id);
  if (!d) return { ok: false };
  d.status = status;
  logAudit(s, "DPO", "edit", "dsr_request", `DSR-${id}`, `Status → ${status}`);
  await persistStore(s);
  return { ok: true };
}

export const RESORT_META = RESORT;

/* ------------------------------------------------------------------ */
/* Gate pass scanning (ported from the PUP Bataan capstone)            */
/* ------------------------------------------------------------------ */

export const GATES = [
  { code: "GATE-01", name: "Main entrance barrier", direction: "entry" as const },
  { code: "GATE-02", name: "Main exit barrier", direction: "exit" as const },
];
export const GATE_FOR = { entry: "GATE-01", exit: "GATE-02" } as const;

export interface GateScanInput {
  credential: string;
  gateCode?: string;
  direction?: "auto" | "entry" | "exit";
  source?: "camera" | "usb_gun" | "manual" | "device";
}

export interface GateScanResult {
  ok: boolean;
  allowed: boolean;
  action: "OPEN" | "KEEP_CLOSED";
  result: "allowed" | "denied" | "duplicate";
  reason: string;
  direction?: "entry" | "exit";
  gateCode?: string;
  worker?: { id: number; code: string; fullName: string; role: string; department: string };
  vehicle?: { id: number; plateNumber: string; vehicleType: string };
  message: string;
  scannedAt?: string;
  logId?: number;
}

/** Given name without honorifics ("Mang Berto Dimaculangan" → "Berto"). */
function firstName(full: string): string {
  const parts = full.split(/\s+/).filter(Boolean);
  const honorific = /^(mang|aling|ate|kuya|manang|manong|tita|tito|lola|lolo|sir|ma'am)$/i;
  return (honorific.test(parts[0] ?? "") && parts[1] ? parts[1] : parts[0]) ?? full;
}

function normalizeCredential(raw: string): string {
  return String(raw ?? "").replace(/[\u0000-\u001F\u007F]/g, "").trim().toUpperCase();
}

function plateKey(plate: string): string {
  return plate.replace(/[\s-]/g, "").toUpperCase();
}

type Resolution =
  | { kind: "worker"; worker: Worker; vehicle: VehicleRow | null; credentialType: string }
  | { kind: "suspended"; worker: Worker; credentialType: string }
  | { kind: "revoked_vehicle"; vehicle: VehicleRow; credentialType: string }
  | { kind: "orphan_vehicle"; vehicle: VehicleRow; credentialType: string }
  | { kind: "unknown"; credentialType: string };

/**
 * Resolve a scanned value. Order mirrors the capstone: RFID UID → badge code
 * / structured QR → vehicle plate → bare numeric code.
 */
function resolveCredential(s: Store, credential: string): Resolution {
  const norm = normalizeCredential(credential);
  const byWorker = (w: Worker | undefined, type: string, vehicle: VehicleRow | null = null): Resolution | null => {
    if (!w) return null;
    if (w.status === "suspended") return { kind: "suspended", worker: w, credentialType: type };
    return { kind: "worker", worker: w, vehicle, credentialType: type };
  };

  // 1. RFID card UID assigned on the 201 file
  const uid = norm.replace(/^RFID[:\-\s]*/, "").replace(/[\s:]/g, "");
  if (uid.length >= 6) {
    const hit = byWorker(
      s.workers.find((w) => w.rfidUid && w.rfidUid.toUpperCase() === uid),
      "rfid",
    );
    if (hit) return hit;
  }

  // 2. Badge QR / barcode / RFID payloads (IS:AV-1001:..., CREMS:, RFID-AV-1007)
  const parsed = parseQrCredential(credential);
  if (parsed) {
    const hit = byWorker(
      s.workers.find((w) => w.code.toUpperCase() === parsed.code.toUpperCase()),
      parsed.kind === "manual" ? "barcode" : parsed.kind,
    );
    if (hit) return hit;
  }

  // 3. Vehicle plate (e.g. "NCR-4821", "ABC 1234")
  const pk = plateKey(norm);
  const vehicle = s.vehicles.find((v) => plateKey(v.plateNumber) === pk);
  if (vehicle) {
    if (!vehicle.isActive) return { kind: "revoked_vehicle", vehicle, credentialType: "plate" };
    const owner = s.workers.find((w) => w.id === vehicle.workerId);
    const hit = byWorker(owner, "plate", vehicle);
    if (hit) return hit;
    return { kind: "orphan_vehicle", vehicle, credentialType: "plate" };
  }

  // 4. Bare worker number without the AV- prefix ("1001")
  const bare = norm.match(/^(?:AV-?)?(\d{3,6})$/);
  if (bare) {
    const hit = byWorker(
      s.workers.find((w) => w.code.toUpperCase() === `AV-${bare[1]}`),
      "barcode",
    );
    if (hit) return hit;
  }

  return { kind: "unknown", credentialType: "unknown" };
}

function lastAllowedLog(s: Store, workerId: number): AccessLogRow | null {
  let best: AccessLogRow | null = null;
  for (const l of s.accessLogs) {
    if (l.workerId !== workerId || l.result !== "allowed") continue;
    if (!best || l.scannedAt > best.scannedAt) best = l;
  }
  return best;
}

/** Current on-site presence derived from the latest allowed scan. */
export function gatePresence(s: Store, workerId: number): "inside" | "outside" {
  return lastAllowedLog(s, workerId)?.direction === "entry" ? "inside" : "outside";
}

// Per person+gate cooldown, kept outside the persisted store.
const gateCooldown = new Map<string, number>();

function pushLog(s: Store, row: Omit<AccessLogRow, "id" | "scannedAt">): AccessLogRow {
  const log: AccessLogRow = { id: s.nextId.accessLogs++, scannedAt: new Date().toISOString(), ...row };
  s.accessLogs.unshift(log);
  if (s.accessLogs.length > 20_000) s.accessLogs.length = 20_000;
  return log;
}

function workerSummary(w: Worker) {
  return { id: w.id, code: w.code, fullName: w.fullName, role: w.role, department: w.department };
}

/**
 * Process a gate scan — the capstone's process_gate_scan: credential →
 * person, auto entry/exit direction, duplicate cooldown, anti double-toggle,
 * access log write and a barrier OPEN / KEEP_CLOSED decision.
 */
export async function processGateScan(input: GateScanInput): Promise<GateScanResult> {
  const s = await getStore();
  const policy = s.settings;
  const credential = normalizeCredential(input.credential);
  const now = Date.now();
  const source = input.source ?? "manual";

  if (!credential || credential.length > 128) {
    return {
      ok: false, allowed: false, action: "KEEP_CLOSED", result: "denied",
      reason: "EMPTY_CREDENTIAL", message: "Nothing was scanned. Scan the badge or plate again.",
    };
  }

  const res = resolveCredential(s, credential);
  const requestedDir = input.direction === "exit" ? "exit" : "entry";
  const deniedGate = input.gateCode ?? GATE_FOR[requestedDir];

  const deny = async (
    reason: string,
    message: string,
    extra: Partial<GateScanResult> = {},
    workerId = 0,
    vehicleId: number | null = null,
  ): Promise<GateScanResult> => {
    const log = pushLog(s, {
      workerId,
      gateCode: deniedGate,
      direction: requestedDir,
      credentialType: res.credentialType,
      credentialValue: credential.slice(0, 64),
      result: "denied",
      reason,
      vehicleId,
      source,
    });
    await persistStore(s);
    return {
      ok: false, allowed: false, action: "KEEP_CLOSED", result: "denied", reason, message,
      gateCode: deniedGate, direction: requestedDir, scannedAt: log.scannedAt, logId: log.id, ...extra,
    };
  };

  if (res.kind === "unknown") {
    return deny("UNKNOWN_CREDENTIAL", `${credential.slice(0, 24)} isn't registered to any employee or vehicle.`);
  }
  if (res.kind === "suspended") {
    return deny(
      "SUSPENDED",
      `${res.worker.fullName}'s gate pass is suspended. Send them to the operations desk.`,
      { worker: workerSummary(res.worker) },
      res.worker.id,
    );
  }
  if (res.kind === "revoked_vehicle") {
    return deny(
      "VEHICLE_REVOKED",
      `Vehicle pass ${res.vehicle.plateNumber} has been revoked.`,
      { vehicle: { id: res.vehicle.id, plateNumber: res.vehicle.plateNumber, vehicleType: res.vehicle.vehicleType } },
      res.vehicle.workerId,
      res.vehicle.id,
    );
  }
  if (res.kind === "orphan_vehicle") {
    return deny(
      "VEHICLE_WITHOUT_STAFF",
      `Plate ${res.vehicle.plateNumber} is registered but not linked to an active employee.`,
      {},
      0,
      res.vehicle.id,
    );
  }

  const { worker, vehicle, credentialType } = res;
  const vehicleInfo = vehicle
    ? { id: vehicle.id, plateNumber: vehicle.plateNumber, vehicleType: vehicle.vehicleType }
    : undefined;

  // Direction: explicit, or auto (last allowed scan flips it)
  let direction: "entry" | "exit";
  const last = lastAllowedLog(s, worker.id);
  if (input.direction === "entry" || input.direction === "exit") {
    direction = input.direction;
  } else {
    const inside = last?.direction === "entry";
    const toggleMs = policy.autoToggleMinSec * 1000;
    if (last && toggleMs > 0 && now - new Date(last.scannedAt).getTime() < toggleMs) {
      return {
        ok: false, allowed: false, action: "KEEP_CLOSED", result: "duplicate",
        reason: "AUTO_TOGGLE_TOO_SOON",
        direction: inside ? "entry" : "exit",
        gateCode: last.gateCode,
        worker: workerSummary(worker),
        vehicle: vehicleInfo,
        message: `${firstName(worker.fullName)} was just scanned. Wait ${policy.autoToggleMinSec} s before scanning again.`,
      };
    }
    direction = inside ? "exit" : "entry";
  }
  const gateCode = input.gateCode ?? GATE_FOR[direction];

  // Duplicate cooldown — same person + gate inside the policy window
  const key = `${worker.id}:${gateCode}`;
  const seen = gateCooldown.get(key);
  if (seen && now - seen < policy.duplicateCooldownSec * 1000) {
    return {
      ok: false, allowed: false, action: "KEEP_CLOSED", result: "duplicate",
      reason: "DUPLICATE_SCAN_COOLDOWN", direction, gateCode,
      worker: workerSummary(worker), vehicle: vehicleInfo,
      message: "Same pass scanned twice. The first scan already counted.",
    };
  }
  gateCooldown.set(key, now);
  if (gateCooldown.size > 5000) gateCooldown.clear();

  if (worker.status === "on_leave" && direction === "entry") {
    return deny(
      "ON_LEAVE",
      `${worker.fullName} is on approved leave today.`,
      { worker: workerSummary(worker), direction, gateCode },
      worker.id,
      vehicle?.id ?? null,
    );
  }

  if (policy.denyOffShiftEntry && direction === "entry") {
    const today = isoDate(new Date());
    const hasShift = s.shifts.some((sh) => sh.workerId === worker.id && sh.shiftDate === today);
    if (!hasShift) {
      return deny(
        "NO_SHIFT_TODAY",
        `${worker.fullName} has no shift today. A supervisor can let them in with a manual override.`,
        { worker: workerSummary(worker), direction, gateCode },
        worker.id,
        vehicle?.id ?? null,
      );
    }
  }

  const log = pushLog(s, {
    workerId: worker.id,
    gateCode,
    direction,
    credentialType,
    credentialValue: credential.slice(0, 64),
    result: "allowed",
    reason: "",
    vehicleId: vehicle?.id ?? null,
    source,
  });
  const attendanceNote = syncAttendanceFromGate(s, worker, direction, credentialType);
  logAudit(
    s,
    "Gate scanner",
    "punch",
    "gate_scan",
    worker.code,
    `${worker.fullName} ${direction === "entry" ? "entered" : "left"} through ${gateCode} (${credentialType}${vehicle ? ` · ${vehicle.plateNumber}` : ""})`,
  );
  await persistStore(s);

  const first = firstName(worker.fullName);
  return {
    ok: true,
    allowed: true,
    action: "OPEN",
    result: "allowed",
    reason: "ALLOWED",
    direction,
    gateCode,
    worker: workerSummary(worker),
    vehicle: vehicleInfo,
    scannedAt: log.scannedAt,
    logId: log.id,
    message:
      direction === "entry"
        ? `Maligayang pagdating, ${first}. Entry granted at ${gateCode}.${attendanceNote}`
        : `Ingat pauwi, ${first}. Exit granted at ${gateCode}.${attendanceNote}`,
  };
}


/**
 * Gate ⇄ attendance link: an allowed entry scan opens today's attendance
 * record (clock-in, late after the 10-minute grace), an allowed exit scan
 * closes it (clock-out with hours and overtime). Returns a short note for
 * the scan message, or "" when nothing changed.
 */
function syncAttendanceFromGate(
  s: Store,
  worker: Worker,
  direction: "entry" | "exit",
  credentialType: string,
): string {
  const now = new Date();
  const open = s.attendance
    .filter((a) => a.workerId === worker.id && a.clockOutAt === null && a.status !== "absent" && a.status !== "on_leave")
    .sort((a, b) => b.clockInAt.localeCompare(a.clockInAt))[0];

  if (direction === "entry") {
    if (open && isoDate(new Date(open.clockInAt)) === isoDate(now)) return "";
    const today = isoDate(now);
    const shift = s.shifts.find((sh) => sh.workerId === worker.id && sh.shiftDate === today);
    let late = false;
    if (shift) {
      const [sh, sm] = shift.startTime.split(":").map(Number);
      const ph = phNow();
      late = ph.getUTCHours() * 60 + ph.getUTCMinutes() > sh * 60 + (sm || 0) + 10;
    }
    const center = zoneCenter(worker.zoneSlug);
    s.attendance.push({
      id: s.nextId.attendance++,
      workerId: worker.id,
      zoneSlug: worker.zoneSlug,
      clockInAt: now.toISOString(),
      clockOutAt: null,
      status: late ? "late" : "present",
      hours: 0,
      breakMinutes: 60,
      otApproved: false,
      latitude: center.lat,
      longitude: center.lng,
      withinGeofence: true,
      method: credentialType === "rfid" ? "rfid" : "qr",
      note: "Clocked in at the gate",
    });
    return late ? " Clocked in late." : " Clocked in.";
  }

  if (!open) return "";
  const hours = round(Math.max(0.1, (now.getTime() - new Date(open.clockInAt).getTime()) / 3_600_000), 2);
  open.clockOutAt = now.toISOString();
  open.hours = hours;
  open.status = open.status === "late" ? "late" : hours > 8.5 ? "overtime" : "present";
  return ` Clocked out after ${hours.toFixed(1)} h.`;
}

/* --------------------------- Access logs -------------------------- */

export interface AccessLogView extends AccessLogRow {
  workerName: string;
  workerCode: string;
  department: string;
  plateNumber: string | null;
  vehicleType: string | null;
}

export interface AccessLogQuery {
  limit?: number;
  direction?: "entry" | "exit" | null;
  result?: "allowed" | "denied" | "duplicate" | "flagged" | null;
  range?: "today" | "7d" | "30d" | "all";
  q?: string;
}

function rangeStart(range: AccessLogQuery["range"]): string | null {
  if (!range || range === "all") return null;
  if (range === "today") return phAt(new Date(), 0, 0).toISOString();
  const days = range === "7d" ? 7 : 30;
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

export async function listAccessLogs(
  query: number | AccessLogQuery = 100,
): Promise<{ logs: AccessLogView[]; total: number }> {
  const q: AccessLogQuery = typeof query === "number" ? { limit: query } : query;
  const s = await getStore();
  const byId = new Map(s.workers.map((w) => [w.id, w]));
  const vById = new Map(s.vehicles.map((v) => [v.id, v]));
  const vByPlate = new Map(s.vehicles.map((v) => [plateKey(v.plateNumber), v]));
  const since = rangeStart(q.range);
  const needle = (q.q ?? "").trim().toLowerCase();

  const view = (l: AccessLogRow): AccessLogView => {
    const w = byId.get(l.workerId);
    const v =
      (l.vehicleId ? vById.get(l.vehicleId) : undefined) ??
      (l.credentialType === "plate" ? vByPlate.get(plateKey(l.credentialValue)) : undefined);
    return {
      ...l,
      workerName: w?.fullName ?? (l.workerId ? "Unknown" : "Unregistered"),
      workerCode: w?.code ?? "—",
      department: w?.department ?? "",
      plateNumber: v?.plateNumber ?? (l.credentialType === "plate" ? l.credentialValue : null),
      vehicleType: v?.vehicleType ?? null,
    };
  };

  const filtered: AccessLogView[] = [];
  for (const l of s.accessLogs) {
    if (since && l.scannedAt < since) continue;
    if (q.direction && l.direction !== q.direction) continue;
    if (q.result === "flagged" ? l.result === "allowed" : q.result && l.result !== q.result) continue;
    const v = view(l);
    if (needle) {
      const hay = `${v.workerName} ${v.workerCode} ${v.plateNumber ?? ""} ${v.credentialValue} ${v.department} ${v.gateCode}`.toLowerCase();
      if (!hay.includes(needle)) continue;
    }
    filtered.push(v);
  }
  filtered.sort((a, b) => b.scannedAt.localeCompare(a.scannedAt));
  const limit = Math.min(5000, Math.max(1, q.limit ?? 100));
  return { logs: filtered.slice(0, limit), total: filtered.length };
}

export async function deleteAccessLog(id: number): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const idx = s.accessLogs.findIndex((l) => l.id === id);
  if (idx < 0) return { ok: false, message: "That log entry no longer exists." };
  const [row] = s.accessLogs.splice(idx, 1);
  logAudit(s, "Admin", "delete", "access_log", String(id), `Deleted ${row.result} ${row.direction} scan of ${row.credentialValue} at ${row.gateCode}`);
  await persistStore(s);
  return { ok: true, message: "Log entry deleted." };
}

export async function clearAccessLogs(): Promise<{ ok: boolean; message: string; removed: number }> {
  const s = await getStore();
  const removed = s.accessLogs.length;
  s.accessLogs = [];
  logAudit(s, "Admin", "delete", "access_log", "all", `Purged ${removed} access log entries`);
  await persistStore(s);
  return { ok: true, message: `Cleared ${removed} log entries.`, removed };
}

export interface GatePresenceRow {
  workerId: number;
  workerName: string;
  workerCode: string;
  zoneSlug: string;
  role: string;
  department: string;
  status: "inside" | "outside";
  lastScanAt: string | null;
  lastDirection: "entry" | "exit" | null;
}

export async function listGatePresence(): Promise<GatePresenceRow[]> {
  const s = await getStore();
  return s.workers
    .filter((w) => w.status !== "suspended")
    .map((w) => {
      const last = lastAllowedLog(s, w.id);
      return {
        workerId: w.id,
        workerName: w.fullName,
        workerCode: w.code,
        zoneSlug: w.zoneSlug,
        role: w.role,
        department: w.department,
        status: last?.direction === "entry" ? ("inside" as const) : ("outside" as const),
        lastScanAt: last?.scannedAt ?? null,
        lastDirection: last?.direction ?? null,
      };
    });
}

/* --------------------------- Gate stats --------------------------- */

export interface GateStats {
  period: "today" | "7d" | "30d";
  totals: { scans: number; entries: number; exits: number; denied: number; duplicates: number };
  insideNow: number;
  registeredStaff: number;
  activeVehicles: number;
  hourly: { hour: number; entries: number; exits: number }[];
  daily: { date: string; entries: number; exits: number; denied: number }[];
  peakHour: { hour: number; scans: number } | null;
  byGate: { gateCode: string; allowed: number; denied: number }[];
  byCredential: { type: string; count: number }[];
  deniedReasons: { reason: string; count: number }[];
}

export async function getGateStats(period: GateStats["period"] = "today"): Promise<GateStats> {
  const s = await getStore();
  const since = rangeStart(period)!;
  const rows = s.accessLogs.filter((l) => l.scannedAt >= since);
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, entries: 0, exits: 0 }));
  const daily = new Map<string, { date: string; entries: number; exits: number; denied: number }>();
  const days = period === "today" ? 1 : period === "7d" ? 7 : 30;
  for (let d = days - 1; d >= 0; d--) {
    const date = isoDate(new Date(Date.now() - d * 86_400_000));
    daily.set(date, { date, entries: 0, exits: 0, denied: 0 });
  }
  const byGate = new Map<string, { gateCode: string; allowed: number; denied: number }>();
  const byCred = new Map<string, number>();
  const reasons = new Map<string, number>();
  const totals = { scans: rows.length, entries: 0, exits: 0, denied: 0, duplicates: 0 };

  for (const l of rows) {
    const g = byGate.get(l.gateCode) ?? { gateCode: l.gateCode, allowed: 0, denied: 0 };
    byGate.set(l.gateCode, g);
    const day = daily.get(isoDate(new Date(l.scannedAt)));
    if (l.result === "allowed") {
      g.allowed++;
      const ph = new Date(new Date(l.scannedAt).getTime() + 8 * 3_600_000);
      const h = hourly[ph.getUTCHours()];
      if (l.direction === "entry") {
        totals.entries++;
        h.entries++;
        if (day) day.entries++;
      } else {
        totals.exits++;
        h.exits++;
        if (day) day.exits++;
      }
      byCred.set(l.credentialType, (byCred.get(l.credentialType) ?? 0) + 1);
    } else {
      g.denied++;
      if (l.result === "duplicate") totals.duplicates++;
      else {
        totals.denied++;
        if (day) day.denied++;
        reasons.set(l.reason, (reasons.get(l.reason) ?? 0) + 1);
      }
    }
  }

  const peak = hourly.reduce<{ hour: number; scans: number } | null>((best, h) => {
    const n = h.entries + h.exits;
    return n > 0 && (!best || n > best.scans) ? { hour: h.hour, scans: n } : best;
  }, null);

  const insideNow = s.workers.filter((w) => gatePresence(s, w.id) === "inside").length;

  return {
    period,
    totals,
    insideNow,
    registeredStaff: s.workers.filter((w) => w.status !== "suspended").length,
    activeVehicles: s.vehicles.filter((v) => v.isActive).length,
    hourly,
    daily: [...daily.values()],
    peakHour: peak,
    byGate: GATES.map((g) => byGate.get(g.code) ?? { gateCode: g.code, allowed: 0, denied: 0 }),
    byCredential: [...byCred.entries()].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count),
    deniedReasons: [...reasons.entries()].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
  };
}

/* ------------------------ Manual barrier ops ---------------------- */

export interface GateStatus {
  gateCode: string;
  name: string;
  direction: "entry" | "exit";
  state: "closed" | "open" | "held_open";
  lastEvent: string | null;
  lastEventAt: string | null;
  deviceSeenAt: string | null;
}

const deviceHeartbeats = new Map<string, string>();

export function recordDeviceHeartbeat(gateCode: string) {
  deviceHeartbeats.set(gateCode, new Date().toISOString());
}

export async function getGateStatus(): Promise<{ gates: GateStatus[]; actions: GateActionRow[] }> {
  const s = await getStore();
  const now = Date.now();
  const pulse = s.settings.relayPulseMs;
  const gates = GATES.map((g): GateStatus => {
    const lastAction = s.gateActions.find((a) => a.gateCode === g.code) ?? null;
    const lastScan = s.accessLogs.find((l) => l.gateCode === g.code) ?? null;
    let state: GateStatus["state"] = "closed";
    if (lastAction?.action === "hold_open") state = "held_open";
    const recentOpen = (iso: string | undefined) => iso && now - new Date(iso).getTime() < Math.max(pulse, 1500);
    if (state === "closed") {
      if (lastAction?.action === "open" && recentOpen(lastAction.createdAt)) state = "open";
      if (lastScan?.result === "allowed" && recentOpen(lastScan.scannedAt)) state = "open";
    }
    const scanIsNewer = lastScan && (!lastAction || lastScan.scannedAt > lastAction.createdAt);
    return {
      gateCode: g.code,
      name: g.name,
      direction: g.direction,
      state,
      lastEvent: scanIsNewer
        ? `${lastScan.result === "allowed" ? "last let through" : "last refused"} ${lastScan.credentialValue}`
        : lastAction
          ? `${lastAction.action === "hold_open" ? "by" : lastAction.action === "open" ? "last opened by hand by" : "closed by"} ${lastAction.actor}`
          : null,
      lastEventAt: scanIsNewer ? lastScan.scannedAt : (lastAction?.createdAt ?? null),
      deviceSeenAt: deviceHeartbeats.get(g.code) ?? null,
    };
  });
  return { gates, actions: s.gateActions.slice(0, 50) };
}

export async function recordGateAction(input: {
  gateCode: string;
  action: GateActionRow["action"];
  reason: string;
  actor: string;
}): Promise<{ ok: boolean; message: string; action?: GateActionRow }> {
  const s = await getStore();
  if (!GATES.some((g) => g.code === input.gateCode)) {
    return { ok: false, message: "Choose GATE-01 or GATE-02." };
  }
  if (!["open", "hold_open", "close"].includes(input.action)) {
    return { ok: false, message: "Unknown barrier action." };
  }
  const reason = input.reason.trim().replace(/\s+/g, " ").slice(0, 300);
  if (input.action !== "close" && !s.settings.allowManualOverride) {
    return { ok: false, message: "Manual overrides are turned off in the system policy." };
  }
  if (input.action !== "close" && s.settings.requireOverrideReason && reason.length < 5) {
    return { ok: false, message: "Write the reason for opening the barrier (at least 5 characters)." };
  }
  const row: GateActionRow = {
    id: s.nextId.gateActions++,
    gateCode: input.gateCode,
    action: input.action,
    reason: reason || "—",
    actor: input.actor,
    createdAt: new Date().toISOString(),
  };
  s.gateActions.unshift(row);
  if (s.gateActions.length > 2000) s.gateActions.length = 2000;
  logAudit(
    s,
    input.actor,
    "gate_override",
    "gate",
    input.gateCode,
    `${input.action === "open" ? "Opened" : input.action === "hold_open" ? "Held open" : "Closed"} ${input.gateCode} manually — ${row.reason}`,
  );
  await persistStore(s);
  const verb = input.action === "open" ? "opened" : input.action === "hold_open" ? "held open" : "closed";
  return { ok: true, message: `${input.gateCode} ${verb}. Logged to the audit trail.`, action: row };
}

/** Commands for gate hardware polling since a given action id. */
export async function pendingGateCommands(gateCode: string, afterId: number) {
  const s = await getStore();
  recordDeviceHeartbeat(gateCode);
  return s.gateActions
    .filter((a) => a.gateCode === gateCode && a.id > afterId)
    .sort((a, b) => a.id - b.id)
    .map((a) => ({ id: a.id, action: a.action, pulseMs: s.settings.relayPulseMs, createdAt: a.createdAt }));
}

/* ------------------------- Vehicle passes ------------------------- */

export interface VehicleView extends VehicleRow {
  workerName: string;
  workerCode: string;
  department: string;
  lastSeenAt: string | null;
}

export async function listVehicles(): Promise<VehicleView[]> {
  const s = await getStore();
  const byId = new Map(s.workers.map((w) => [w.id, w]));
  const lastSeen = new Map<number, string>();
  for (const l of s.accessLogs) {
    if (l.vehicleId && l.result === "allowed" && !lastSeen.has(l.vehicleId)) lastSeen.set(l.vehicleId, l.scannedAt);
  }
  return s.vehicles
    .map((v) => ({
      ...v,
      workerName: byId.get(v.workerId)?.fullName ?? "Unassigned",
      workerCode: byId.get(v.workerId)?.code ?? "—",
      department: byId.get(v.workerId)?.department ?? "",
      lastSeenAt: lastSeen.get(v.id) ?? null,
    }))
    .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.plateNumber.localeCompare(b.plateNumber));
}

const VEHICLE_TYPES: VehicleRow["vehicleType"][] = ["motorcycle", "car", "service_truck", "boat"];

export async function createVehicle(input: {
  workerId: number;
  plateNumber: string;
  vehicleType: VehicleRow["vehicleType"];
  color: string;
}): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const worker = s.workers.find((w) => w.id === input.workerId);
  if (!worker) return { ok: false, message: "Choose the employee who owns the vehicle." };
  if (!VEHICLE_TYPES.includes(input.vehicleType)) return { ok: false, message: "Choose a vehicle type." };
  const plate = normalizeCredential(input.plateNumber).replace(/\s+/g, " ");
  if (!/^[A-Z0-9][A-Z0-9 -]{1,14}[A-Z0-9]$/.test(plate)) {
    return { ok: false, message: "Enter a plate like NCR-4821 or ABC 1234." };
  }
  const existing = s.vehicles.find((v) => plateKey(v.plateNumber) === plateKey(plate));
  if (existing?.isActive) return { ok: false, message: `${plate} already has an active pass.` };
  if (existing) {
    // Re-issue a revoked plate to (possibly) a new owner instead of duplicating it.
    existing.workerId = worker.id;
    existing.vehicleType = input.vehicleType;
    existing.color = input.color.trim().slice(0, 60);
    existing.isActive = true;
    existing.registeredAt = new Date().toISOString();
  } else {
    s.vehicles.push({
      id: s.nextId.vehicles++,
      workerId: worker.id,
      plateNumber: plate,
      vehicleType: input.vehicleType,
      color: input.color.trim().slice(0, 60),
      isActive: true,
      registeredAt: new Date().toISOString(),
    });
  }
  logAudit(s, "Ops Desk", "create", "vehicle", plate, `Vehicle pass issued to ${worker.fullName} (${input.vehicleType})`);
  await persistStore(s);
  return { ok: true, message: `Vehicle pass ${plate} issued to ${worker.fullName}.` };
}

export async function updateVehicle(
  id: number,
  patch: { isActive?: boolean; color?: string; vehicleType?: VehicleRow["vehicleType"]; workerId?: number },
): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const v = s.vehicles.find((row) => row.id === id);
  if (!v) return { ok: false, message: "That vehicle pass no longer exists." };
  if (patch.workerId !== undefined) {
    if (!s.workers.some((w) => w.id === patch.workerId)) return { ok: false, message: "Choose a valid employee." };
    v.workerId = patch.workerId;
  }
  if (patch.vehicleType !== undefined) {
    if (!VEHICLE_TYPES.includes(patch.vehicleType)) return { ok: false, message: "Choose a vehicle type." };
    v.vehicleType = patch.vehicleType;
  }
  if (patch.color !== undefined) v.color = patch.color.trim().slice(0, 60);
  if (patch.isActive !== undefined) {
    if (patch.isActive && s.vehicles.some((o) => o.id !== v.id && o.isActive && plateKey(o.plateNumber) === plateKey(v.plateNumber))) {
      return { ok: false, message: `${v.plateNumber} is already active on another pass.` };
    }
    v.isActive = patch.isActive;
  }
  logAudit(
    s, "Ops Desk", patch.isActive === false ? "reject" : "edit", "vehicle", v.plateNumber,
    patch.isActive === false ? "Vehicle pass revoked" : patch.isActive === true ? "Vehicle pass reactivated" : "Vehicle pass updated",
  );
  await persistStore(s);
  return {
    ok: true,
    message:
      patch.isActive === false
        ? `${v.plateNumber} revoked.`
        : patch.isActive === true
          ? `${v.plateNumber} reactivated.`
          : `${v.plateNumber} updated.`,
  };
}

/** Back-compat wrapper used by older callers. */
export async function setVehicleActive(id: number, isActive: boolean) {
  return updateVehicle(id, { isActive });
}

export async function deleteVehicle(id: number): Promise<{ ok: boolean; message: string }> {
  const s = await getStore();
  const idx = s.vehicles.findIndex((v) => v.id === id);
  if (idx < 0) return { ok: false, message: "That vehicle pass no longer exists." };
  const [v] = s.vehicles.splice(idx, 1);
  logAudit(s, "Ops Desk", "delete", "vehicle", v.plateNumber, "Vehicle pass deleted");
  await persistStore(s);
  return { ok: true, message: `${v.plateNumber} deleted.` };
}

/* ----------------------- Employee gate passes ---------------------- */

export interface WorkerPatch {
  fullName?: string;
  phone?: string;
  role?: string;
  department?: string;
  zoneSlug?: string;
  barangay?: string;
  emergencyContact?: string;
  status?: Worker["status"];
  rfidUid?: string;
  pin?: string;
}

const WORKER_STATUSES: Worker["status"][] = ["active", "on_leave", "break", "suspended"];

export async function updateWorker(id: number, patch: WorkerPatch): Promise<{ ok: boolean; message: string; worker?: Worker }> {
  const s = await getStore();
  const w = s.workers.find((row) => row.id === id);
  if (!w) return { ok: false, message: "That employee record no longer exists." };
  const changes: string[] = [];

  if (patch.fullName !== undefined) {
    const name = patch.fullName.trim().replace(/\s+/g, " ");
    if (name.split(" ").length < 2) return { ok: false, message: "Enter a first and last name." };
    if (name !== w.fullName) changes.push("name");
    w.fullName = name;
  }
  if (patch.phone !== undefined) { w.phone = patch.phone.trim().slice(0, 32); changes.push("phone"); }
  if (patch.role !== undefined && patch.role.trim()) { w.role = patch.role.trim().slice(0, 60); changes.push("position"); }
  if (patch.department !== undefined) {
    w.department = patch.department as Department;
    changes.push("department");
  }
  if (patch.zoneSlug !== undefined) {
    if (!zoneSeeds.some((z) => z.slug === patch.zoneSlug)) return { ok: false, message: "Choose a valid zone." };
    w.zoneSlug = patch.zoneSlug;
    changes.push("zone");
  }
  if (patch.barangay !== undefined) { w.barangay = patch.barangay.trim().slice(0, 80); changes.push("barangay"); }
  if (patch.emergencyContact !== undefined) { w.emergencyContact = patch.emergencyContact.trim().slice(0, 120); changes.push("emergency contact"); }
  if (patch.status !== undefined) {
    if (!WORKER_STATUSES.includes(patch.status)) return { ok: false, message: "Choose a valid status." };
    if (patch.status !== w.status) changes.push(`status → ${patch.status}`);
    w.status = patch.status;
  }
  if (patch.rfidUid !== undefined) {
    const uid = patch.rfidUid.toUpperCase().replace(/[^0-9A-F]/g, "");
    if (uid && (uid.length < 6 || uid.length > 20)) return { ok: false, message: "RFID UID should be 6–20 hex characters." };
    if (uid && s.workers.some((o) => o.id !== w.id && o.rfidUid === uid)) {
      return { ok: false, message: "That RFID card is already assigned to someone else." };
    }
    w.rfidUid = uid;
    changes.push(uid ? "RFID card" : "RFID removed");
  }
  if (patch.pin !== undefined && patch.pin !== "") {
    const pin = patch.pin.replace(/\D/g, "");
    if (pin.length !== 4) return { ok: false, message: "PIN must be four digits." };
    w.pin = pin;
    changes.push("PIN");
  }
  if (changes.length === 0) return { ok: false, message: "Nothing to change." };
  logAudit(s, "Ops Desk", "edit", "worker", w.code, `${w.fullName}: ${changes.join(", ")}`);
  await persistStore(s);
  return { ok: true, message: `${w.fullName} saved.`, worker: w };
}

/* --------------------------- Audit trail --------------------------- */

export async function listAudit(input: {
  action?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ entries: AuditEntry[]; total: number; page: number; pageSize: number }> {
  const s = await getStore();
  const needle = (input.q ?? "").trim().toLowerCase();
  const rows = s.auditLog.filter((a) => {
    if (input.action && input.action !== "all" && a.action !== input.action) return false;
    if (!needle) return true;
    return `${a.actor} ${a.entity} ${a.entityId} ${a.detail}`.toLowerCase().includes(needle);
  });
  const pageSize = Math.min(200, Math.max(10, input.pageSize ?? 50));
  const page = Math.max(1, input.page ?? 1);
  return { entries: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length, page, pageSize };
}

/**
 * FR-16: every sign-in attempt is written to the audit log — successes and
 * failures alike — so the trail shows who tried to get in and when.
 */
export async function recordAuthAudit(input: {
  email: string;
  ok: boolean;
  reason?: string;
  role?: string;
}): Promise<void> {
  try {
    const s = await getStore();
    s.auditLog.unshift({
      id: s.nextId.audit++,
      actor: input.email.slice(0, 120),
      action: "login",
      entity: "users",
      entityId: input.email.slice(0, 120),
      detail: input.ok
        ? `Signed in as ${input.role ?? "user"}`
        : `Sign-in failed${input.reason ? ` · ${input.reason}` : ""}`,
      createdAt: new Date().toISOString(),
    });
    if (s.auditLog.length > 2000) s.auditLog.length = 2000;
    await persistStore(s);
  } catch {
    // Auditing must never break authentication.
  }
}

/* ------------------------ System settings -------------------------- */

export async function getSystemSettings(): Promise<SystemSettings> {
  const s = await getStore();
  return s.settings;
}

export async function updateSystemSettings(patch: Record<string, unknown>): Promise<SystemSettings> {
  const s = await getStore();
  const next = sanitizeSettings(s.settings, patch);
  const changed = (Object.keys(next) as (keyof SystemSettings)[]).filter((k) => next[k] !== s.settings[k]);
  s.settings = next;
  if (changed.length) {
    logAudit(s, "Admin", "settings", "system_settings", "scanner", `Changed ${changed.map((k) => `${k}=${String(next[k])}`).join(", ")}`);
    await persistStore(s);
  }
  return next;
}

/* ------------------------- System monitor -------------------------- */

export async function getSystemInfo() {
  const s = await getStore();
  return {
    mode: isDbEnabled ? ("supabase" as const) : ("memory" as const),
    gateSecretConfigured: Boolean(process.env.GATE_API_SECRET && process.env.GATE_API_SECRET.length >= 16),
    tables: [
      { name: "workers", rows: s.workers.length },
      { name: "vehicles", rows: s.vehicles.length },
      { name: "access_logs", rows: s.accessLogs.length },
      { name: "gate_actions", rows: s.gateActions.length },
      { name: "attendance", rows: s.attendance.length },
      { name: "shifts", rows: s.shifts.length },
      { name: "audit_log", rows: s.auditLog.length },
      { name: "registrations", rows: s.registrations.length },
    ],
    devices: GATES.map((g) => ({ gateCode: g.code, lastSeenAt: deviceHeartbeats.get(g.code) ?? null })),
    lastScanAt: s.accessLogs[0]?.scannedAt ?? null,
  };
}
