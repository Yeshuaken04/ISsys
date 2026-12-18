import { DbError, isDbEnabled, rest } from "./index";
import { DedupeCache } from "@/lib/scanner";
import type { Store } from "@/lib/data";
import { DEFAULT_SYSTEM_SETTINGS } from "@/lib/settings";

/**
 * Supabase (PostgREST) persistence for the IS SYSTEM store.
 *
 * The runtime keeps one in-memory `Store`; every business rule runs against
 * it. When SUPABASE_URL / SUPABASE_SECRET_KEY are set the store is hydrated
 * from Postgres on cold start and **only the rows that changed** are written
 * back after each mutation (upsert by id + delete of removed ids).
 *
 * Writes are serialised through a single queue so two scans that land at
 * the same moment can never interleave their writes, and a failed write is
 * retried on the next mutation because the snapshot is only advanced after
 * the database confirms it.
 *
 * Without Supabase every function here is a no-op (pure demo mode).
 */

function toIso(v: unknown): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

function toIsoOrNull(v: unknown): string | null {
  return v == null ? null : toIso(v);
}

/**
 * True when PostgREST reports the table is missing from the schema cache
 * (PGRST205) — happens while a migration is still pending. Those tables are
 * skipped instead of failing the whole write.
 */
function isMissingTable(err: unknown): boolean {
  return err instanceof DbError && err.status === 404 && /PGRST205|42P01|does not exist/i.test(err.body);
}

type Row = Record<string, unknown>;

/** Hydrate the Store from Postgres. Returns null when the DB is empty. */
export async function loadStore(): Promise<Store | null> {
  if (!isDbEnabled) return null;

  const tables = [
    "workers",
    "shifts",
    "attendance",
    "corrections",
    "tasks",
    "evaluations",
    "applicants",
    "broadcasts",
    "tips",
    "swaps",
    "registrations",
    "consents",
    "dsr_requests",
    "audit_log",
    "vehicles",
    "access_logs",
    "gate_actions",
    "system_settings",
  ] as const;

  const results = await Promise.all(
    tables.map((t) => fetchAll(t).catch(() => [] as Row[])),
  );
  const [
    workerRows,
    shiftRows,
    attendanceRows,
    correctionRows,
    taskRows,
    evalRows,
    applicantRows,
    broadcastRows,
    tipRows,
    swapRows,
    registrationRows,
    consentRows,
    dsrRows,
    auditRows,
    vehicleRows,
    accessLogRows,
    gateActionRows,
    settingsRows,
  ] = results;

  if (workerRows.length === 0) return null;

  const maxId = (rows: Row[]) =>
    rows.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1;

  const loaded: Store = {
    workers: workerRows.map((w) => ({
      id: w.id as number,
      code: w.code as string,
      fullName: w.full_name as string,
      role: w.role as string,
      department: w.department as Store["workers"][number]["department"],
      zoneSlug: w.zone_slug as string,
      age: w.age as number,
      barangay: w.barangay as string,
      emergencyContact: w.emergency_contact as string,
      pin: w.pin as string,
      phone: w.phone as string,
      dialect: w.dialect as Store["workers"][number]["dialect"],
      hourlyRate: w.hourly_rate as number,
      fairnessScore: w.fairness_score as number,
      punctualityScore: w.punctuality_score as number,
      weekendShifts: w.weekend_shifts as number,
      holidayShifts: w.holiday_shifts as number,
      nightShifts: w.night_shifts as number,
      status: w.status as Store["workers"][number]["status"],
      tenureMonths: w.tenure_months as number,
      avatarHue: w.avatar_hue as number,
      certifications: (w.certifications as string[]) ?? [],
      certExpiry: w.cert_expiry as string,
      joinedAt: toIso(w.joined_at),
      rfidUid: (w.rfid_uid as string | null) ?? "",
    })),
    shifts: shiftRows.map((s) => ({
      id: s.id as number,
      workerId: s.worker_id as number,
      zoneSlug: s.zone_slug as string,
      title: s.title as string,
      shiftDate: s.shift_date as string,
      startTime: s.start_time as string,
      endTime: s.end_time as string,
      status: s.status as Store["shifts"][number]["status"],
      note: s.note as string,
      sortIndex: s.sort_index as number,
    })),
    attendance: attendanceRows.map((a) => ({
      id: a.id as number,
      workerId: a.worker_id as number,
      zoneSlug: a.zone_slug as string,
      clockInAt: toIso(a.clock_in_at),
      clockOutAt: toIsoOrNull(a.clock_out_at),
      status: a.status as Store["attendance"][number]["status"],
      hours: a.hours as number,
      breakMinutes: a.break_minutes as number,
      otApproved: a.ot_approved as boolean,
      latitude: a.latitude as number,
      longitude: a.longitude as number,
      withinGeofence: a.within_geofence as boolean,
      method: a.method as Store["attendance"][number]["method"],
      note: a.note as string,
    })),
    corrections: correctionRows.map((c) => ({
      id: c.id as number,
      workerId: c.worker_id as number,
      attendanceDate: c.attendance_date as string,
      requestedIn: c.requested_in as string,
      requestedOut: c.requested_out as string,
      reason: c.reason as string,
      status: c.status as Store["corrections"][number]["status"],
      createdAt: toIso(c.created_at),
    })),
    tasks: taskRows.map((t) => ({
      id: t.id as number,
      title: t.title as string,
      zoneSlug: t.zone_slug as string,
      assigneeId: t.assignee_id as number,
      status: t.status as Store["tasks"][number]["status"],
      priority: t.priority as Store["tasks"][number]["priority"],
      dueTime: t.due_time as string,
    })),
    evaluations: evalRows.map((e) => ({
      id: e.id as number,
      workerId: e.worker_id as number,
      reviewer: e.reviewer as string,
      period: e.period as string,
      rating: e.rating as number,
      punctuality: e.punctuality as number,
      teamwork: e.teamwork as number,
      guestCare: e.guest_care as number,
      summary: e.summary as string,
      createdAt: toIso(e.created_at),
    })),
    applicants: applicantRows.map((a) => ({
      id: a.id as number,
      fullName: a.full_name as string,
      role: a.role as string,
      department: a.department as Store["applicants"][number]["department"],
      barangay: a.barangay as string,
      stage: a.stage as Store["applicants"][number]["stage"],
      note: a.note as string,
      appliedAt: a.applied_at as string,
    })),
    broadcasts: broadcastRows.map((b) => ({
      id: b.id as number,
      severity: b.severity as Store["broadcasts"][number]["severity"],
      title: b.title as string,
      body: b.body as string,
      zoneSlug: (b.zone_slug as string) ?? null,
      author: b.author as string,
      createdAt: toIso(b.created_at),
    })),
    tips: tipRows.map((t) => ({
      id: t.id as number,
      workerId: t.worker_id as number,
      zoneSlug: t.zone_slug as string,
      amount: t.amount as number,
      hours: t.hours as number,
      note: t.note as string,
      entryDate: t.entry_date as string,
      createdAt: toIso(t.created_at),
    })),
    swaps: swapRows.map((s) => ({
      id: s.id as number,
      shiftId: s.shift_id as number,
      requesterId: s.requester_id as number,
      targetId: s.target_id as number,
      note: s.note as string,
      status: s.status as Store["swaps"][number]["status"],
      createdAt: toIso(s.created_at),
      decidedAt: toIsoOrNull(s.decided_at),
    })),
    registrations: registrationRows.map((r) => ({
      id: r.id as number,
      token: r.token as string,
      fullName: r.full_name as string,
      phone: r.phone as string,
      email: r.email as string,
      role: r.role as string,
      department: r.department as Store["registrations"][number]["department"],
      zoneSlug: r.zone_slug as string,
      barangay: r.barangay as string,
      emergencyContact: r.emergency_contact as string,
      certifications: (r.certifications as string[]) ?? [],
      photoConsent: r.photo_consent as boolean,
      dataConsent: r.data_consent as boolean,
      sensitiveConsent: r.sensitive_consent as boolean,
      privacyNoticeVersion: r.privacy_notice_version as string,
      status: r.status as Store["registrations"][number]["status"],
      reviewerNote: r.reviewer_note as string,
      submittedAt: toIso(r.submitted_at),
      workerId: (r.worker_id as number) ?? undefined,
      employeeCode: (r.employee_code as string) ?? undefined,
    })),
    consents: consentRows.map((c) => ({
      id: c.id as number,
      workerId: c.worker_id as number,
      workerName: c.worker_name as string,
      kind: c.kind as Store["consents"][number]["kind"],
      version: c.version as string,
      grantedAt: toIso(c.granted_at),
      withdrawnAt: toIsoOrNull(c.withdrawn_at),
    })),
    dsrRequests: dsrRows.map((r) => ({
      id: r.id as number,
      workerId: r.worker_id as number,
      workerName: r.worker_name as string,
      kind: r.kind as Store["dsrRequests"][number]["kind"],
      detail: r.detail as string,
      status: r.status as Store["dsrRequests"][number]["status"],
      dueDate: r.due_date as string,
      createdAt: toIso(r.created_at),
    })),
    auditLog: auditRows.map((a) => ({
      id: a.id as number,
      actor: a.actor as string,
      action: a.action as Store["auditLog"][number]["action"],
      entity: a.entity as string,
      entityId: a.entity_id as string,
      detail: a.detail as string,
      createdAt: toIso(a.created_at),
    })),
    vehicles: vehicleRows.map((v) => ({
      id: v.id as number,
      workerId: v.worker_id as number,
      plateNumber: v.plate_number as string,
      vehicleType: v.vehicle_type as Store["vehicles"][number]["vehicleType"],
      color: v.color as string,
      isActive: v.is_active as boolean,
      registeredAt: toIso(v.registered_at),
    })),
    accessLogs: accessLogRows.map((l) => ({
      id: l.id as number,
      workerId: l.worker_id as number,
      gateCode: l.gate_code as string,
      direction: l.direction as Store["accessLogs"][number]["direction"],
      credentialType: l.credential_type as string,
      credentialValue: l.credential_value as string,
      result: l.result as Store["accessLogs"][number]["result"],
      reason: l.reason as string,
      scannedAt: toIso(l.scanned_at),
      vehicleId: (l.vehicle_id as number | null) ?? null,
      source: (l.source as string) ?? "",
    })),
    gateActions: gateActionRows.map((g) => ({
      id: g.id as number,
      gateCode: g.gate_code as string,
      action: g.action as Store["gateActions"][number]["action"],
      reason: g.reason as string,
      actor: g.actor as string,
      createdAt: toIso(g.created_at),
    })),
    settings: {
      ...DEFAULT_SYSTEM_SETTINGS,
      ...((settingsRows.find((r) => Number(r.id) === 1)?.value as object | undefined) ?? {}),
    },
    punchCache: new DedupeCache(3000),
    nextId: {
      attendance: maxId(attendanceRows),
      shifts: maxId(shiftRows),
      tips: maxId(tipRows),
      swaps: maxId(swapRows),
      corrections: maxId(correctionRows),
      tasks: maxId(taskRows),
      evaluations: maxId(evalRows),
      applicants: maxId(applicantRows),
      broadcasts: maxId(broadcastRows),
      workers: maxId(workerRows),
      registrations: maxId(registrationRows),
      consents: maxId(consentRows),
      dsr: maxId(dsrRows),
      audit: maxId(auditRows),
      vehicles: maxId(vehicleRows),
      accessLogs: maxId(accessLogRows),
      gateActions: maxId(gateActionRows),
    },
  };

  snapshot = buildSnapshot(loaded);
  return loaded;
}


const nullable = (v: string | null | undefined) => (v == null ? null : v);

interface TableSpec {
  table: string;
  rows: (s: Store) => Row[];
}

/** Store → table rows. Order matters only for readability (no FKs). */
const TABLES: TableSpec[] = [
  {
    table: "workers",
    rows: (s) =>
      s.workers.map((w) => ({
      id: w.id,
      code: w.code,
      full_name: w.fullName,
      role: w.role,
      department: w.department,
      zone_slug: w.zoneSlug,
      age: w.age,
      barangay: w.barangay,
      emergency_contact: w.emergencyContact,
      pin: w.pin,
      phone: w.phone,
      dialect: w.dialect,
      hourly_rate: w.hourlyRate,
      fairness_score: w.fairnessScore,
      punctuality_score: w.punctualityScore,
      weekend_shifts: w.weekendShifts,
      holiday_shifts: w.holidayShifts,
      night_shifts: w.nightShifts,
      status: w.status,
      tenure_months: w.tenureMonths,
      avatar_hue: w.avatarHue,
      certifications: w.certifications,
      cert_expiry: w.certExpiry,
      joined_at: w.joinedAt,
      rfid_uid: w.rfidUid || null,
    })),
  },
  {
    table: "shifts",
    rows: (s) =>
      s.shifts.map((r) => ({
      id: r.id,
      worker_id: r.workerId,
      zone_slug: r.zoneSlug,
      title: r.title,
      shift_date: r.shiftDate,
      start_time: r.startTime,
      end_time: r.endTime,
      status: r.status,
      note: r.note,
      sort_index: r.sortIndex,
    })),
  },
  {
    table: "attendance",
    rows: (s) =>
      s.attendance.map((a) => ({
      id: a.id,
      worker_id: a.workerId,
      zone_slug: a.zoneSlug,
      clock_in_at: a.clockInAt,
      clock_out_at: nullable(a.clockOutAt),
      status: a.status,
      hours: a.hours,
      break_minutes: a.breakMinutes,
      ot_approved: a.otApproved,
      latitude: a.latitude,
      longitude: a.longitude,
      within_geofence: a.withinGeofence,
      method: a.method,
      note: a.note,
    })),
  },
  {
    table: "corrections",
    rows: (s) =>
      s.corrections.map((c) => ({
      id: c.id,
      worker_id: c.workerId,
      attendance_date: c.attendanceDate,
      requested_in: c.requestedIn,
      requested_out: c.requestedOut,
      reason: c.reason,
      status: c.status,
      created_at: c.createdAt,
    })),
  },
  {
    table: "tasks",
    rows: (s) =>
      s.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      zone_slug: t.zoneSlug,
      assignee_id: t.assigneeId,
      status: t.status,
      priority: t.priority,
      due_time: t.dueTime,
    })),
  },
  {
    table: "evaluations",
    rows: (s) =>
      s.evaluations.map((e) => ({
      id: e.id,
      worker_id: e.workerId,
      reviewer: e.reviewer,
      period: e.period,
      rating: e.rating,
      punctuality: e.punctuality,
      teamwork: e.teamwork,
      guest_care: e.guestCare,
      summary: e.summary,
      created_at: e.createdAt,
    })),
  },
  {
    table: "applicants",
    rows: (s) =>
      s.applicants.map((a) => ({
      id: a.id,
      full_name: a.fullName,
      role: a.role,
      department: a.department,
      barangay: a.barangay,
      stage: a.stage,
      note: a.note,
      applied_at: a.appliedAt,
    })),
  },
  {
    table: "broadcasts",
    rows: (s) =>
      s.broadcasts.map((b) => ({
      id: b.id,
      severity: b.severity,
      title: b.title,
      body: b.body,
      zone_slug: b.zoneSlug,
      author: b.author,
      created_at: b.createdAt,
    })),
  },
  {
    table: "tips",
    rows: (s) =>
      s.tips.map((t) => ({
      id: t.id,
      worker_id: t.workerId,
      zone_slug: t.zoneSlug,
      amount: t.amount,
      hours: t.hours,
      note: t.note,
      entry_date: t.entryDate,
      created_at: t.createdAt,
    })),
  },
  {
    table: "swaps",
    rows: (s) =>
      s.swaps.map((sw) => ({
      id: sw.id,
      shift_id: sw.shiftId,
      requester_id: sw.requesterId,
      target_id: sw.targetId,
      note: sw.note,
      status: sw.status,
      created_at: sw.createdAt,
      decided_at: nullable(sw.decidedAt),
    })),
  },
  {
    table: "registrations",
    rows: (s) =>
      s.registrations.map((r) => ({
      id: r.id,
      token: r.token,
      full_name: r.fullName,
      phone: r.phone,
      email: r.email,
      role: r.role,
      department: r.department,
      zone_slug: r.zoneSlug,
      barangay: r.barangay,
      emergency_contact: r.emergencyContact,
      certifications: r.certifications,
      photo_consent: r.photoConsent,
      data_consent: r.dataConsent,
      sensitive_consent: r.sensitiveConsent,
      privacy_notice_version: r.privacyNoticeVersion,
      status: r.status,
      reviewer_note: r.reviewerNote,
      submitted_at: r.submittedAt,
      worker_id: r.workerId ?? null,
      employee_code: r.employeeCode ?? null,
    })),
  },
  {
    table: "consents",
    rows: (s) =>
      s.consents.map((c) => ({
      id: c.id,
      worker_id: c.workerId,
      worker_name: c.workerName,
      kind: c.kind,
      version: c.version,
      granted_at: c.grantedAt,
      withdrawn_at: nullable(c.withdrawnAt),
    })),
  },
  {
    table: "dsr_requests",
    rows: (s) =>
      s.dsrRequests.map((r) => ({
      id: r.id,
      worker_id: r.workerId,
      worker_name: r.workerName,
      kind: r.kind,
      detail: r.detail,
      status: r.status,
      due_date: r.dueDate,
      created_at: r.createdAt,
    })),
  },
  {
    table: "audit_log",
    rows: (s) =>
      s.auditLog.map((a) => ({
      id: a.id,
      actor: a.actor,
      action: a.action,
      entity: a.entity,
      entity_id: a.entityId,
      detail: a.detail,
      created_at: a.createdAt,
    })),
  },
  {
    table: "vehicles",
    rows: (s) =>
      s.vehicles.map((v) => ({
      id: v.id,
      worker_id: v.workerId,
      plate_number: v.plateNumber,
      vehicle_type: v.vehicleType,
      color: v.color,
      is_active: v.isActive,
      registered_at: v.registeredAt,
    })),
  },
  {
    table: "access_logs",
    rows: (s) =>
      s.accessLogs.map((l) => ({
      id: l.id,
      worker_id: l.workerId,
      gate_code: l.gateCode,
      direction: l.direction,
      credential_type: l.credentialType,
      credential_value: l.credentialValue,
      result: l.result,
      reason: l.reason,
      scanned_at: l.scannedAt,
      vehicle_id: l.vehicleId ?? null,
      source: l.source ?? "",
    })),
  },
  {
    table: "gate_actions",
    rows: (s) =>
      s.gateActions.map((g) => ({
        id: g.id,
        gate_code: g.gateCode,
        action: g.action,
        reason: g.reason,
        actor: g.actor,
        created_at: g.createdAt,
      })),
  },
  {
    table: "system_settings",
    rows: (s) => [{ id: 1, value: s.settings, updated_at: new Date(0).toISOString() }],
  },
];

/** Last state confirmed by the database: table → (id → serialised row). */
let snapshot: Map<string, Map<string, string>> | null = null;
/** Tables / columns PostgREST reported missing (pending migration). */
const missingTables = new Set<string>();
const missingColumns = new Map<string, Set<string>>();

function buildSnapshot(s: Store): Map<string, Map<string, string>> {
  const snap = new Map<string, Map<string, string>>();
  for (const spec of TABLES) {
    const m = new Map<string, string>();
    for (const row of spec.rows(s)) m.set(String(row.id), JSON.stringify(row));
    snap.set(spec.table, m);
  }
  return snap;
}

async function fetchAll(table: string): Promise<Row[]> {
  const out: Row[] = [];
  const page = 1000;
  for (let offset = 0; ; offset += page) {
    const rows = await rest<Row[]>(table, {
      query: `select=*&order=id.asc&limit=${page}&offset=${offset}`,
    });
    out.push(...rows);
    if (rows.length < page) break;
  }
  return out;
}

function stripMissing(table: string, rows: Row[]): Row[] {
  const cols = missingColumns.get(table);
  if (!cols || cols.size === 0) return rows;
  return rows.map((r) => {
    const copy = { ...r };
    for (const c of cols) delete copy[c];
    return copy;
  });
}

/** Column name from a PGRST204 "Could not find the 'x' column" error. */
function missingColumn(err: unknown): string | null {
  if (!(err instanceof DbError)) return null;
  const m = /Could not find the '([^']+)' column/i.exec(err.body);
  return m ? m[1] : null;
}

const CHUNK = 400;

async function upsertRows(table: string, rows: Row[]): Promise<void> {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const slice = rows.slice(i, i + CHUNK);
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        await rest(table, {
          method: "POST",
          query: "on_conflict=id",
          prefer: "resolution=merge-duplicates,return=minimal",
          body: stripMissing(table, slice),
        });
        break;
      } catch (err) {
        const col = missingColumn(err);
        if (col && attempt < 3) {
          console.warn(`[db] ${table}.${col} missing — run the latest migration. Saving without it.`);
          if (!missingColumns.has(table)) missingColumns.set(table, new Set());
          missingColumns.get(table)!.add(col);
          continue;
        }
        throw err;
      }
    }
  }
}

async function deleteIds(table: string, ids: string[]): Promise<void> {
  for (let i = 0; i < ids.length; i += 200) {
    const slice = ids.slice(i, i + 200);
    await rest(table, {
      method: "DELETE",
      query: `id=in.(${slice.map((v) => encodeURIComponent(v)).join(",")})`,
      prefer: "return=minimal",
    });
  }
}

async function writeDiff(s: Store): Promise<void> {
  const next = buildSnapshot(s);
  const prev = snapshot ?? new Map<string, Map<string, string>>();

  for (const spec of TABLES) {
    if (missingTables.has(spec.table)) continue;
    const before = prev.get(spec.table) ?? new Map<string, string>();
    const after = next.get(spec.table)!;

    const changed: Row[] = [];
    for (const [id, json] of after) {
      if (before.get(id) !== json) changed.push(JSON.parse(json) as Row);
    }
    const removed = [...before.keys()].filter((id) => !after.has(id));

    try {
      if (changed.length) await upsertRows(spec.table, changed);
      if (removed.length) await deleteIds(spec.table, removed);
      prev.set(spec.table, after);
    } catch (err) {
      if (isMissingTable(err)) {
        console.warn(`[db] table "${spec.table}" missing — run supabase/migrations. Skipping.`);
        missingTables.add(spec.table);
        continue;
      }
      // Leave this table's snapshot untouched so the next write retries it.
      console.error(`[db] saving ${spec.table} failed:`, err instanceof Error ? err.message : err);
    }
  }
  snapshot = prev;
}

let queue: Promise<void> = Promise.resolve();

/**
 * Save the rows that changed since the last successful write. Calls are
 * serialised; awaiting the returned promise waits for this write to land.
 */
export function persistStore(s: Store): Promise<void> {
  if (!isDbEnabled) return Promise.resolve();
  const run = queue.then(() => writeDiff(s));
  queue = run.catch(() => undefined);
  return run;
}

/**
 * Replace everything in the database with `s` (demo reset / first seed).
 */
export function replaceStore(s: Store): Promise<void> {
  if (!isDbEnabled) return Promise.resolve();
  const run = queue.then(async () => {
    for (const spec of TABLES) {
      if (missingTables.has(spec.table)) continue;
      try {
        await rest(spec.table, {
          method: "DELETE",
          query: "id=not.is.null",
          prefer: "return=minimal",
        });
      } catch (err) {
        if (isMissingTable(err)) {
          missingTables.add(spec.table);
          continue;
        }
        throw err;
      }
    }
    snapshot = new Map();
    await writeDiff(s);
  });
  queue = run.catch(() => undefined);
  return run;
}
