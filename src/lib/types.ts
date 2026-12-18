/** Shared, serialisable domain types for IS SYSTEM (Baybayin Cove Resort). */

export type ZoneKind =
  | "beach"
  | "pool"
  | "kitchen"
  | "rooms"
  | "boats"
  | "gate";

export type Department =
  | "Lifeguard"
  | "Front Desk"
  | "Housekeeping"
  | "Boatman"
  | "Kitchen"
  | "Waiter"
  | "Maintenance"
  | "Tour Guide";

export type AttendanceStatus =
  | "present"
  | "late"
  | "overtime"
  | "absent"
  | "on_leave"
  | "break";

export type ShiftStatus =
  | "scheduled"
  | "approved"
  | "swap_requested"
  | "conflict";

export type PunchMethod = "pin" | "qr" | "rfid" | "biometric" | "swipe" | "selfie";

export type Severity = "critical" | "warning" | "info";

export type Dialect = "English" | "Tagalog" | "Cebuano";

export type RoleKey = "admin" | "supervisor" | "worker";

export interface Zone {
  id: number;
  slug: string;
  name: string;
  kind: ZoneKind;
  capacity: number;
  posX: number;
  posZ: number;
  radiusM: number;
  accent: string;
  onDuty: number;
  onBreak?: number;
  lateCount?: number;
}

export interface Worker {
  id: number;
  code: string;
  fullName: string;
  role: string;
  department: Department;
  zoneSlug: string;
  age: number;
  barangay: string;
  emergencyContact: string;
  pin: string;
  phone: string;
  dialect: Dialect;
  hourlyRate: number;
  fairnessScore: number;
  punctualityScore: number;
  weekendShifts: number;
  holidayShifts: number;
  nightShifts: number;
  status: "active" | "on_leave" | "break" | "suspended";
  tenureMonths: number;
  avatarHue: number;
  certifications: string[];
  certExpiry: string;
  joinedAt: string;
  /** RFID card UID assigned to this worker's badge (capstone rfid_uid). */
  rfidUid: string;
}

export interface AttendanceRecord {
  id: number;
  workerId: number;
  zoneSlug: string;
  clockInAt: string;
  clockOutAt: string | null;
  status: AttendanceStatus;
  hours: number;
  breakMinutes: number;
  otApproved: boolean;
  latitude: number;
  longitude: number;
  withinGeofence: boolean;
  method: PunchMethod;
  note: string;
}

export interface AttendanceRow extends AttendanceRecord {
  workerName: string;
  workerCode: string;
  role: string;
  department: Department;
  barangay: string;
  zoneName: string;
  avatarHue: number;
}

export interface ShiftCard {
  id: number;
  workerId: number;
  workerName: string;
  workerCode: string;
  department: Department;
  zoneSlug: string;
  title: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  status: ShiftStatus;
  note: string;
  sortIndex: number;
  avatarHue: number;
}

export interface CorrectionRequest {
  id: number;
  workerId: number;
  workerName: string;
  workerCode: string;
  attendanceDate: string;
  requestedIn: string;
  requestedOut: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface ZoneTask {
  id: number;
  title: string;
  zoneSlug: string;
  zoneName: string;
  assigneeId: number;
  assigneeName: string;
  assigneeHue: number;
  status: "todo" | "in_progress" | "done";
  priority: "urgent" | "normal" | "low";
  dueTime: string;
}

export interface Evaluation {
  id: number;
  workerId: number;
  workerName: string;
  workerCode: string;
  department: Department;
  reviewer: string;
  period: string;
  rating: number;
  punctuality: number;
  teamwork: number;
  guestCare: number;
  summary: string;
  createdAt: string;
}

export interface Applicant {
  id: number;
  fullName: string;
  role: string;
  department: Department;
  barangay: string;
  stage: "applicant" | "interview" | "trial" | "hired";
  note: string;
  appliedAt: string;
}

export interface Broadcast {
  id: number;
  severity: Severity;
  title: string;
  body: string;
  zoneSlug: string | null;
  author: string;
  createdAt: string;
}

export interface TipEntry {
  id: number;
  workerId: number;
  workerName: string;
  workerCode: string;
  zoneSlug: string;
  amount: number;
  hours: number;
  note: string;
  entryDate: string;
  createdAt: string;
}

export interface SwapRequest {
  id: number;
  shiftId: number;
  requesterId: number;
  requesterName: string;
  targetId: number;
  targetName: string;
  targetCode: string;
  shiftDate: string;
  zoneSlug: string;
  zoneName: string;
  note: string;
  status: "pending" | "approved" | "declined";
  createdAt: string;
  decidedAt: string | null;
}

export interface FairnessSwapSuggestion {
  fromWorkerId: number;
  fromWorker: string;
  toWorkerId: number;
  toWorker: string;
  shiftTitle: string;
  hoursDelta: number;
  fairnessGain: number;
  label: string;
}

export interface FairnessSnapshot {
  index: number;
  spread: number;
  overtimeWorkers: number;
  topZones: { zone: string; index: number }[];
  distribution: { label: string; hours: number; target: number }[];
  suggestions: FairnessSwapSuggestion[];
}

export interface DailyTrendPoint {
  day: string;
  date: string;
  present: number;
  late: number;
  absent: number;
  overtime: number;
  weather: "clear" | "rain" | "surge";
}

export interface OverviewStats {
  onSite: number;
  scheduled: number;
  late: number;
  absent: number;
  overtime: number;
  onLeave: number;
  onBreak: number;
  hoursTracked: number;
  incomeSecured: number;
  fairnessIndex: number;
  punctualityRate: number;
  localHirePct: number;
  guestToStaff: number;
  activeBroadcasts: number;
  shiftsTodayTotal: number;
}

export interface OverviewPayload {
  generatedAt: string;
  resortName: string;
  companyName: string;
  location: string;
  zones: Zone[];
  stats: OverviewStats;
  fairness: FairnessSnapshot;
  trend30d: DailyTrendPoint[];
  attendance: AttendanceRow[];
  shifts: ShiftCard[];
  workers: Worker[];
  corrections: CorrectionRequest[];
  tasks: ZoneTask[];
  evaluations: Evaluation[];
  applicants: Applicant[];
  broadcasts: Broadcast[];
  tips: TipEntry[];
  swaps: SwapRequest[];
  registrations: PendingRegistration[];
  privacy: PrivacyPayload;
}

export interface PendingRegistration {
  id: number;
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
  privacyNoticeVersion: string;
  status: "pending" | "approved" | "changes_requested" | "rejected";
  reviewerNote: string;
  submittedAt: string;
  workerId?: number;
  employeeCode?: string;
}

export interface ConsentRecord {
  id: number;
  workerId: number;
  workerName: string;
  kind: "data_processing" | "photo_use" | "sensitive_fields" | "marketing";
  version: string;
  grantedAt: string;
  withdrawnAt: string | null;
}

export interface DataSubjectRequest {
  id: number;
  workerId: number;
  workerName: string;
  kind: "access" | "rectification" | "erasure" | "portability" | "objection";
  detail: string;
  status: "received" | "in_review" | "fulfilled" | "rejected";
  dueDate: string;
  createdAt: string;
}

export interface AuditEntry {
  id: number;
  actor: string;
  action:
    | "view"
    | "create"
    | "edit"
    | "delete"
    | "import"
    | "export"
    | "approve"
    | "reject"
    | "consent_withdraw"
    | "punch"
    | "gate_override"
    | "settings"
    | "login"
    | "user_admin";
  entity: string;
  entityId: string;
  detail: string;
  createdAt: string;
}

export interface PrivacyPayload {
  consents: ConsentRecord[];
  dsrRequests: DataSubjectRequest[];
  auditLog: AuditEntry[];
  noticeVersion: string;
  dpoContact: string;
  maskModeDefault: boolean;
}

export interface ClockPayload {
  workerCode?: string;
  workerId?: number;
  /** Raw QR/barcode/RFID scan payload — parsed by lib/scanner. */
  credential?: string;
  pin?: string;
  zoneSlug?: string;
  latitude?: number;
  longitude?: number;
  method?: PunchMethod;
  direction?: "in" | "out";
}

export interface ClockResult {
  ok: boolean;
  message: string;
  status?: AttendanceStatus;
  withinGeofence?: boolean;
  distanceM?: number;
  record?: AttendanceRecord;
  fairnessDelta?: number;
}
