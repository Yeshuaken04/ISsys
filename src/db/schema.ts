import {
  boolean,
  integer,
  pgTable,
  real,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * IS SYSTEM — Baybayin Cove Resort (Sitio Dalampasigan, Brgy. Look)
 * Relational schema for zones, employees (201 files), shifts, attendance,
 * correction requests, zone Kanban tasks, performance evaluations,
 * recruitment applicants, and resort broadcasts.
 */

export const zones = pgTable("zones", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  kind: text("kind").notNull(), // beach | pool | kitchen | rooms | boats | gate
  capacity: integer("capacity").notNull(),
  posX: real("pos_x").notNull(),
  posZ: real("pos_z").notNull(),
  radiusM: integer("radius_m").notNull().default(150),
  accent: text("accent").notNull().default("#1F7A8C"),
});

export const workers = pgTable("workers", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  fullName: text("full_name").notNull(),
  role: text("role").notNull(),
  department: text("department").notNull().default("Front Desk"),
  zoneSlug: text("zone_slug").notNull(),
  age: integer("age").notNull().default(28),
  barangay: text("barangay").notNull().default("Brgy. Look"),
  emergencyContact: text("emergency_contact").notNull().default(""),
  pin: text("pin").notNull().default("0000"),
  phone: text("phone").notNull().default(""),
  dialect: text("dialect").notNull().default("Tagalog"),
  hourlyRate: real("hourly_rate").notNull().default(78.5),
  fairnessScore: integer("fairness_score").notNull().default(82),
  punctualityScore: integer("punctuality_score").notNull().default(91),
  weekendShifts: integer("weekend_shifts").notNull().default(2),
  holidayShifts: integer("holiday_shifts").notNull().default(1),
  nightShifts: integer("night_shifts").notNull().default(1),
  status: text("status").notNull().default("active"), // active | on_leave | break
  tenureMonths: integer("tenure_months").notNull().default(18),
  avatarHue: integer("avatar_hue").notNull().default(188),
  certifications: text("certifications").array().notNull().default([]),
  certExpiry: text("cert_expiry").notNull().default("2026-12-30"),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shifts = pgTable("shifts", {
  id: serial("id").primaryKey(),
  workerId: integer("worker_id").notNull(),
  zoneSlug: text("zone_slug").notNull(),
  title: text("title").notNull(),
  shiftDate: text("shift_date").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  status: text("status").notNull().default("scheduled"), // scheduled | approved | swap_requested | conflict
  note: text("note").notNull().default(""),
  sortIndex: integer("sort_index").notNull().default(0),
});

export const attendance = pgTable("attendance", {
  id: serial("id").primaryKey(),
  workerId: integer("worker_id").notNull(),
  zoneSlug: text("zone_slug").notNull(),
  clockInAt: timestamp("clock_in_at", { withTimezone: true }).notNull().defaultNow(),
  clockOutAt: timestamp("clock_out_at", { withTimezone: true }),
  status: text("status").notNull().default("present"), // present | late | overtime | absent | on_leave | break
  hours: real("hours").notNull().default(0),
  breakMinutes: integer("break_minutes").notNull().default(60),
  otApproved: boolean("ot_approved").notNull().default(false),
  latitude: real("latitude").notNull().default(13.8162),
  longitude: real("longitude").notNull().default(120.6291),
  withinGeofence: boolean("within_geofence").notNull().default(true),
  method: text("method").notNull().default("qr"),
  note: text("note").notNull().default(""),
});

export const corrections = pgTable("corrections", {
  id: serial("id").primaryKey(),
  workerId: integer("worker_id").notNull(),
  attendanceDate: text("attendance_date").notNull(),
  requestedIn: text("requested_in").notNull(),
  requestedOut: text("requested_out").notNull(),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("pending"), // pending | approved | rejected
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  zoneSlug: text("zone_slug").notNull(),
  assigneeId: integer("assignee_id").notNull(),
  status: text("status").notNull().default("todo"), // todo | in_progress | done
  priority: text("priority").notNull().default("normal"), // urgent | normal | low
  dueTime: text("due_time").notNull().default("14:00"),
});

export const evaluations = pgTable("evaluations", {
  id: serial("id").primaryKey(),
  workerId: integer("worker_id").notNull(),
  reviewer: text("reviewer").notNull(),
  period: text("period").notNull(),
  rating: real("rating").notNull().default(4.4),
  punctuality: integer("punctuality").notNull().default(92),
  teamwork: integer("teamwork").notNull().default(90),
  guestCare: integer("guest_care").notNull().default(94),
  summary: text("summary").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const applicants = pgTable("applicants", {
  id: serial("id").primaryKey(),
  fullName: text("full_name").notNull(),
  role: text("role").notNull(),
  department: text("department").notNull(),
  barangay: text("barangay").notNull(),
  stage: text("stage").notNull().default("applicant"), // applicant | interview | trial | hired
  note: text("note").notNull().default(""),
  appliedAt: text("applied_at").notNull(),
});

export const broadcasts = pgTable("broadcasts", {
  id: serial("id").primaryKey(),
  severity: text("severity").notNull().default("info"),
  title: text("title").notNull(),
  body: text("body").notNull(),
  zoneSlug: text("zone_slug"),
  author: text("author").notNull().default("AVEN Duty Desk"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
