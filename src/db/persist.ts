import { db, isDbEnabled, schema } from "./index";
import { DedupeCache } from "@/lib/scanner";
import type { Store } from "@/lib/data";

/**
 * Postgres persistence for the IS SYSTEM demo store.
 *
 * The runtime keeps the same in-memory `Store` shape that `data.ts` has
 * always used — every business rule stays identical. When DATABASE_URL is
 * set (Supabase), the store is hydrated from Postgres on cold start and the
 * full store is written back inside a transaction after each mutation.
 * Without DATABASE_URL every function here is a no-op and the app runs in
 * pure in-memory demo mode.
 */

type Db = NonNullable<typeof db>;

function toIso(v: unknown): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

function toIsoOrNull(v: unknown): string | null {
  return v == null ? null : toIso(v);
}

function toDate(v: string | null | undefined): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

const CHUNK = 400;

async function insertChunked(
  d: Db,
  table: Parameters<Db["insert"]>[0],
  rows: Record<string, unknown>[],
): Promise<void> {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const slice = rows.slice(i, i + CHUNK);
    if (slice.length > 0) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await d.insert(table).values(slice as any);
    }
  }
}

/** Hydrate the Store from Postgres. Returns null when the DB is empty. */
export async function loadStore(): Promise<Store | null> {
  if (!isDbEnabled || !db) return null;
  const d = db;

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
  ] = await Promise.all([
    d.select().from(schema.workers),
    d.select().from(schema.shifts),
    d.select().from(schema.attendance),
    d.select().from(schema.corrections),
    d.select().from(schema.tasks),
    d.select().from(schema.evaluations),
    d.select().from(schema.applicants),
    d.select().from(schema.broadcasts),
    d.select().from(schema.tips),
    d.select().from(schema.swaps),
    d.select().from(schema.registrations),
    d.select().from(schema.consents),
    d.select().from(schema.dsrRequests),
    d.select().from(schema.auditLog),
  ]);

  if (workerRows.length === 0) return null;

  const maxId = (rows: { id: number }[]) =>
    rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;

  return {
    workers: workerRows.map((w) => ({
      id: w.id,
      code: w.code,
      fullName: w.fullName,
      role: w.role,
      department: w.department as Store["workers"][number]["department"],
      zoneSlug: w.zoneSlug,
      age: w.age,
      barangay: w.barangay,
      emergencyContact: w.emergencyContact,
      pin: w.pin,
      phone: w.phone,
      dialect: w.dialect as Store["workers"][number]["dialect"],
      hourlyRate: w.hourlyRate,
      fairnessScore: w.fairnessScore,
      punctualityScore: w.punctualityScore,
      weekendShifts: w.weekendShifts,
      holidayShifts: w.holidayShifts,
      nightShifts: w.nightShifts,
      status: w.status as Store["workers"][number]["status"],
      tenureMonths: w.tenureMonths,
      avatarHue: w.avatarHue,
      certifications: w.certifications ?? [],
      certExpiry: w.certExpiry,
      joinedAt: toIso(w.joinedAt),
    })),
    shifts: shiftRows.map((s) => ({
      id: s.id,
      workerId: s.workerId,
      zoneSlug: s.zoneSlug,
      title: s.title,
      shiftDate: s.shiftDate,
      startTime: s.startTime,
      endTime: s.endTime,
      status: s.status as Store["shifts"][number]["status"],
      note: s.note,
      sortIndex: s.sortIndex,
    })),
    attendance: attendanceRows.map((a) => ({
      id: a.id,
      workerId: a.workerId,
      zoneSlug: a.zoneSlug,
      clockInAt: toIso(a.clockInAt),
      clockOutAt: toIsoOrNull(a.clockOutAt),
      status: a.status as Store["attendance"][number]["status"],
      hours: a.hours,
      breakMinutes: a.breakMinutes,
      otApproved: a.otApproved,
      latitude: a.latitude,
      longitude: a.longitude,
      withinGeofence: a.withinGeofence,
      method: a.method as Store["attendance"][number]["method"],
      note: a.note,
    })),
    corrections: correctionRows.map((c) => ({
      id: c.id,
      workerId: c.workerId,
      attendanceDate: c.attendanceDate,
      requestedIn: c.requestedIn,
      requestedOut: c.requestedOut,
      reason: c.reason,
      status: c.status as Store["corrections"][number]["status"],
      createdAt: toIso(c.createdAt),
    })),
    tasks: taskRows.map((t) => ({
      id: t.id,
      title: t.title,
      zoneSlug: t.zoneSlug,
      assigneeId: t.assigneeId,
      status: t.status as Store["tasks"][number]["status"],
      priority: t.priority as Store["tasks"][number]["priority"],
      dueTime: t.dueTime,
    })),
    evaluations: evalRows.map((e) => ({
      id: e.id,
      workerId: e.workerId,
      reviewer: e.reviewer,
      period: e.period,
      rating: e.rating,
      punctuality: e.punctuality,
      teamwork: e.teamwork,
      guestCare: e.guestCare,
      summary: e.summary,
      createdAt: toIso(e.createdAt),
    })),
    applicants: applicantRows.map((a) => ({
      id: a.id,
      fullName: a.fullName,
      role: a.role,
      department: a.department as Store["applicants"][number]["department"],
      barangay: a.barangay,
      stage: a.stage as Store["applicants"][number]["stage"],
      note: a.note,
      appliedAt: a.appliedAt,
    })),
    broadcasts: broadcastRows.map((b) => ({
      id: b.id,
      severity: b.severity as Store["broadcasts"][number]["severity"],
      title: b.title,
      body: b.body,
      zoneSlug: b.zoneSlug,
      author: b.author,
      createdAt: toIso(b.createdAt),
    })),
    tips: tipRows.map((t) => ({
      id: t.id,
      workerId: t.workerId,
      zoneSlug: t.zoneSlug,
      amount: t.amount,
      hours: t.hours,
      note: t.note,
      entryDate: t.entryDate,
      createdAt: toIso(t.createdAt),
    })),
    swaps: swapRows.map((s) => ({
      id: s.id,
      shiftId: s.shiftId,
      requesterId: s.requesterId,
      targetId: s.targetId,
      note: s.note,
      status: s.status as Store["swaps"][number]["status"],
      createdAt: toIso(s.createdAt),
      decidedAt: toIsoOrNull(s.decidedAt),
    })),
    registrations: registrationRows.map((r) => ({
      id: r.id,
      token: r.token,
      fullName: r.fullName,
      phone: r.phone,
      email: r.email,
      role: r.role,
      department: r.department as Store["registrations"][number]["department"],
      zoneSlug: r.zoneSlug,
      barangay: r.barangay,
      emergencyContact: r.emergencyContact,
      certifications: r.certifications ?? [],
      photoConsent: r.photoConsent,
      dataConsent: r.dataConsent,
      sensitiveConsent: r.sensitiveConsent,
      privacyNoticeVersion: r.privacyNoticeVersion,
      status: r.status as Store["registrations"][number]["status"],
      reviewerNote: r.reviewerNote,
      submittedAt: toIso(r.submittedAt),
      workerId: r.workerId ?? undefined,
      employeeCode: r.employeeCode ?? undefined,
    })),
    consents: consentRows.map((c) => ({
      id: c.id,
      workerId: c.workerId,
      workerName: c.workerName,
      kind: c.kind as Store["consents"][number]["kind"],
      version: c.version,
      grantedAt: toIso(c.grantedAt),
      withdrawnAt: toIsoOrNull(c.withdrawnAt),
    })),
    dsrRequests: dsrRows.map((r) => ({
      id: r.id,
      workerId: r.workerId,
      workerName: r.workerName,
      kind: r.kind as Store["dsrRequests"][number]["kind"],
      detail: r.detail,
      status: r.status as Store["dsrRequests"][number]["status"],
      dueDate: r.dueDate,
      createdAt: toIso(r.createdAt),
    })),
    auditLog: auditRows.map((a) => ({
      id: a.id,
      actor: a.actor,
      action: a.action as Store["auditLog"][number]["action"],
      entity: a.entity,
      entityId: a.entityId,
      detail: a.detail,
      createdAt: toIso(a.createdAt),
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
    },
  };
}

/**
 * Write the whole store back to Postgres in one transaction
 * (delete-all + chunked re-insert keeps explicit ids stable).
 */
export async function persistStore(s: Store): Promise<void> {
  if (!isDbEnabled || !db) return;
  const d = db;

  await d.transaction(async (tx) => {
    await tx.delete(schema.auditLog);
    await tx.delete(schema.dsrRequests);
    await tx.delete(schema.consents);
    await tx.delete(schema.registrations);
    await tx.delete(schema.swaps);
    await tx.delete(schema.tips);
    await tx.delete(schema.broadcasts);
    await tx.delete(schema.applicants);
    await tx.delete(schema.evaluations);
    await tx.delete(schema.tasks);
    await tx.delete(schema.corrections);
    await tx.delete(schema.attendance);
    await tx.delete(schema.shifts);
    await tx.delete(schema.workers);

    await insertChunked(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tx as any,
      schema.workers,
      s.workers.map((w) => ({
        id: w.id,
        code: w.code,
        fullName: w.fullName,
        role: w.role,
        department: w.department,
        zoneSlug: w.zoneSlug,
        age: w.age,
        barangay: w.barangay,
        emergencyContact: w.emergencyContact,
        pin: w.pin,
        phone: w.phone,
        dialect: w.dialect,
        hourlyRate: w.hourlyRate,
        fairnessScore: w.fairnessScore,
        punctualityScore: w.punctualityScore,
        weekendShifts: w.weekendShifts,
        holidayShifts: w.holidayShifts,
        nightShifts: w.nightShifts,
        status: w.status,
        tenureMonths: w.tenureMonths,
        avatarHue: w.avatarHue,
        certifications: w.certifications,
        certExpiry: w.certExpiry,
        joinedAt: toDate(w.joinedAt) ?? new Date(),
      })),
    );

    await insertChunked(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tx as any,
      schema.shifts,
      s.shifts.map((r) => ({
        id: r.id,
        workerId: r.workerId,
        zoneSlug: r.zoneSlug,
        title: r.title,
        shiftDate: r.shiftDate,
        startTime: r.startTime,
        endTime: r.endTime,
        status: r.status,
        note: r.note,
        sortIndex: r.sortIndex,
      })),
    );

    await insertChunked(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tx as any,
      schema.attendance,
      s.attendance.map((a) => ({
        id: a.id,
        workerId: a.workerId,
        zoneSlug: a.zoneSlug,
        clockInAt: toDate(a.clockInAt) ?? new Date(),
        clockOutAt: toDate(a.clockOutAt),
        status: a.status,
        hours: a.hours,
        breakMinutes: a.breakMinutes,
        otApproved: a.otApproved,
        latitude: a.latitude,
        longitude: a.longitude,
        withinGeofence: a.withinGeofence,
        method: a.method,
        note: a.note,
      })),
    );

    await insertChunked(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tx as any,
      schema.corrections,
      s.corrections.map((c) => ({
        id: c.id,
        workerId: c.workerId,
        attendanceDate: c.attendanceDate,
        requestedIn: c.requestedIn,
        requestedOut: c.requestedOut,
        reason: c.reason,
        status: c.status,
        createdAt: toDate(c.createdAt) ?? new Date(),
      })),
    );

    await insertChunked(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tx as any,
      schema.tasks,
      s.tasks.map((t) => ({
        id: t.id,
        title: t.title,
        zoneSlug: t.zoneSlug,
        assigneeId: t.assigneeId,
        status: t.status,
        priority: t.priority,
        dueTime: t.dueTime,
      })),
    );

    await insertChunked(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tx as any,
      schema.evaluations,
      s.evaluations.map((e) => ({
        id: e.id,
        workerId: e.workerId,
        reviewer: e.reviewer,
        period: e.period,
        rating: e.rating,
        punctuality: e.punctuality,
        teamwork: e.teamwork,
        guestCare: e.guestCare,
        summary: e.summary,
        createdAt: toDate(e.createdAt) ?? new Date(),
      })),
    );

    await insertChunked(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tx as any,
      schema.applicants,
      s.applicants.map((a) => ({
        id: a.id,
        fullName: a.fullName,
        role: a.role,
        department: a.department,
        barangay: a.barangay,
        stage: a.stage,
        note: a.note,
        appliedAt: a.appliedAt,
      })),
    );

    await insertChunked(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tx as any,
      schema.broadcasts,
      s.broadcasts.map((b) => ({
        id: b.id,
        severity: b.severity,
        title: b.title,
        body: b.body,
        zoneSlug: b.zoneSlug,
        author: b.author,
        createdAt: toDate(b.createdAt) ?? new Date(),
      })),
    );

    await insertChunked(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tx as any,
      schema.tips,
      s.tips.map((t) => ({
        id: t.id,
        workerId: t.workerId,
        zoneSlug: t.zoneSlug,
        amount: t.amount,
        hours: t.hours,
        note: t.note,
        entryDate: t.entryDate,
        createdAt: toDate(t.createdAt) ?? new Date(),
      })),
    );

    await insertChunked(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tx as any,
      schema.swaps,
      s.swaps.map((sw) => ({
        id: sw.id,
        shiftId: sw.shiftId,
        requesterId: sw.requesterId,
        targetId: sw.targetId,
        note: sw.note,
        status: sw.status,
        createdAt: toDate(sw.createdAt) ?? new Date(),
        decidedAt: toDate(sw.decidedAt),
      })),
    );

    await insertChunked(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tx as any,
      schema.registrations,
      s.registrations.map((r) => ({
        id: r.id,
        token: r.token,
        fullName: r.fullName,
        phone: r.phone,
        email: r.email,
        role: r.role,
        department: r.department,
        zoneSlug: r.zoneSlug,
        barangay: r.barangay,
        emergencyContact: r.emergencyContact,
        certifications: r.certifications,
        photoConsent: r.photoConsent,
        dataConsent: r.dataConsent,
        sensitiveConsent: r.sensitiveConsent,
        privacyNoticeVersion: r.privacyNoticeVersion,
        status: r.status,
        reviewerNote: r.reviewerNote,
        submittedAt: toDate(r.submittedAt) ?? new Date(),
        workerId: r.workerId ?? null,
        employeeCode: r.employeeCode ?? null,
      })),
    );

    await insertChunked(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tx as any,
      schema.consents,
      s.consents.map((c) => ({
        id: c.id,
        workerId: c.workerId,
        workerName: c.workerName,
        kind: c.kind,
        version: c.version,
        grantedAt: toDate(c.grantedAt) ?? new Date(),
        withdrawnAt: toDate(c.withdrawnAt),
      })),
    );

    await insertChunked(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tx as any,
      schema.dsrRequests,
      s.dsrRequests.map((r) => ({
        id: r.id,
        workerId: r.workerId,
        workerName: r.workerName,
        kind: r.kind,
        detail: r.detail,
        status: r.status,
        dueDate: r.dueDate,
        createdAt: toDate(r.createdAt) ?? new Date(),
      })),
    );

    await insertChunked(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tx as any,
      schema.auditLog,
      s.auditLog.map((a) => ({
        id: a.id,
        actor: a.actor,
        action: a.action,
        entity: a.entity,
        entityId: a.entityId,
        detail: a.detail,
        createdAt: toDate(a.createdAt) ?? new Date(),
      })),
    );
  });
}
