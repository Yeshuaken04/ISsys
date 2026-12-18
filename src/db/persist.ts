import { DbError, isDbEnabled, rest } from "./index";
import { DedupeCache } from "@/lib/scanner";
import type { Store } from "@/lib/data";

/**
 * Supabase (PostgREST) persistence for the IS SYSTEM demo store.
 *
 * The runtime keeps the same in-memory `Store` shape that `data.ts` has
 * always used — every business rule stays identical. When SUPABASE_URL and
 * SUPABASE_SECRET_KEY are set, the store is hydrated from Postgres over the
 * REST API on cold start and the full store is written back after each
 * mutation. Without them every function here is a no-op and the app runs in
 * pure in-memory demo mode.
 *
 * PostgREST has no multi-statement transactions, so persistStore does
 * delete-all + chunked re-insert per table sequentially. Tables have no
 * foreign keys, so order does not matter for integrity.
 */

function toIso(v: unknown): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

function toIsoOrNull(v: unknown): string | null {
  return v == null ? null : toIso(v);
}

const CHUNK = 400;

async function insertChunked(
  table: string,
  rows: Record<string, unknown>[],
): Promise<void> {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const slice = rows.slice(i, i + CHUNK);
    if (slice.length === 0) continue;
    try {
      await rest(table, {
        method: "POST",
        prefer: "return=minimal",
        body: slice,
      });
    } catch (err) {
      if (isMissingTable(err)) {
        console.warn(`[db] table "${table}" missing — skipping insert (run migrations)`);
        return;
      }
      throw err;
    }
  }
}

async function deleteAll(table: string): Promise<void> {
  // PostgREST DELETE with a match-all filter removes every row.
  await rest(table, {
    method: "DELETE",
    query: "id=not.is.null",
    prefer: "return=minimal",
  });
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
  ] as const;

  const results = await Promise.all(
    tables.map((t) => rest<Row[]>(t).catch(() => [] as Row[])),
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
  ] = results;

  if (workerRows.length === 0) return null;

  const maxId = (rows: Row[]) =>
    rows.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1;

  return {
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
    })),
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
    },
  };
}

const isoOrNull = (v: string | null | undefined) =>
  v == null ? null : v;

/**
 * Write the whole store back to Postgres (delete-all + chunked re-insert
 * keeps explicit ids stable).
 */
export async function persistStore(s: Store): Promise<void> {
  if (!isDbEnabled) return;

  // Children first, parents last — no FKs, but keeps deletes predictable.
  for (const t of [
    "audit_log",
    "dsr_requests",
    "consents",
    "access_logs",
    "vehicles",
    "registrations",
    "swaps",
    "tips",
    "broadcasts",
    "applicants",
    "evaluations",
    "tasks",
    "corrections",
    "attendance",
    "shifts",
    "workers",
  ]) {
    try {
      await deleteAll(t);
    } catch (err) {
      if (isMissingTable(err)) {
        console.warn(`[db] table "${t}" missing — skipping delete (run migrations)`);
        continue;
      }
      throw err;
    }
  }

  await insertChunked(
    "workers",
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
    })),
  );

  await insertChunked(
    "shifts",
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
  );

  await insertChunked(
    "attendance",
    s.attendance.map((a) => ({
      id: a.id,
      worker_id: a.workerId,
      zone_slug: a.zoneSlug,
      clock_in_at: a.clockInAt,
      clock_out_at: isoOrNull(a.clockOutAt),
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
  );

  await insertChunked(
    "corrections",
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
  );

  await insertChunked(
    "tasks",
    s.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      zone_slug: t.zoneSlug,
      assignee_id: t.assigneeId,
      status: t.status,
      priority: t.priority,
      due_time: t.dueTime,
    })),
  );

  await insertChunked(
    "evaluations",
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
  );

  await insertChunked(
    "applicants",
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
  );

  await insertChunked(
    "broadcasts",
    s.broadcasts.map((b) => ({
      id: b.id,
      severity: b.severity,
      title: b.title,
      body: b.body,
      zone_slug: b.zoneSlug,
      author: b.author,
      created_at: b.createdAt,
    })),
  );

  await insertChunked(
    "tips",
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
  );

  await insertChunked(
    "swaps",
    s.swaps.map((sw) => ({
      id: sw.id,
      shift_id: sw.shiftId,
      requester_id: sw.requesterId,
      target_id: sw.targetId,
      note: sw.note,
      status: sw.status,
      created_at: sw.createdAt,
      decided_at: isoOrNull(sw.decidedAt),
    })),
  );

  await insertChunked(
    "registrations",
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
  );

  await insertChunked(
    "consents",
    s.consents.map((c) => ({
      id: c.id,
      worker_id: c.workerId,
      worker_name: c.workerName,
      kind: c.kind,
      version: c.version,
      granted_at: c.grantedAt,
      withdrawn_at: isoOrNull(c.withdrawnAt),
    })),
  );

  await insertChunked(
    "dsr_requests",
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
  );

  await insertChunked(
    "audit_log",
    s.auditLog.map((a) => ({
      id: a.id,
      actor: a.actor,
      action: a.action,
      entity: a.entity,
      entity_id: a.entityId,
      detail: a.detail,
      created_at: a.createdAt,
    })),
  );

  await insertChunked(
    "vehicles",
    s.vehicles.map((v) => ({
      id: v.id,
      worker_id: v.workerId,
      plate_number: v.plateNumber,
      vehicle_type: v.vehicleType,
      color: v.color,
      is_active: v.isActive,
      registered_at: v.registeredAt,
    })),
  );

  await insertChunked(
    "access_logs",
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
    })),
  );
}
