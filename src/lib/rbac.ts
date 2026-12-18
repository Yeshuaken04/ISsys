/**
 * Role-based access control shared by the server (API guards, layouts) and
 * the client (navigation). Mirrors the capstone's Super Admin / Admin / Guard
 * model on top of IS SYSTEM's roles:
 *
 *   admin       → capstone Super Admin: everything, incl. accounts, audit log,
 *                 system monitor, purging logs, system-wide scanner policy
 *   supervisor  → capstone Admin: workforce, directory, vehicles, gates, reports
 *   guard       → capstone Guard: live scanner, manual barrier override,
 *                 access logs, vehicle lookup
 *   staff       → employee self-service (portal, schedule, inbox)
 *
 * The UI only hides what the server would refuse — every API route checks
 * the same table through `requirePermission`.
 */

export type AuthRole = "admin" | "supervisor" | "guard" | "staff";

export const ROLES: AuthRole[] = ["admin", "supervisor", "guard", "staff"];

export const ROLE_LABEL: Record<AuthRole, string> = {
  admin: "Administrator",
  supervisor: "Supervisor",
  guard: "Gate guard",
  staff: "Staff",
};

export const ROLE_SUMMARY: Record<AuthRole, string> = {
  admin: "Everything, including user accounts, audit log, system monitor and log purges.",
  supervisor: "Workforce, employee directory, vehicle passes, gates and reports.",
  guard: "Live gate scanner, manual barrier override, access logs and vehicle lookup.",
  staff: "Read-only view of schedules and attendance.",
};

export type Permission =
  | "gate.scan" // run scans, see live console
  | "gate.override" // manual open / hold / close with reason
  | "logs.view"
  | "logs.delete"
  | "vehicles.view"
  | "vehicles.manage"
  | "workers.view"
  | "workers.manage"
  | "workforce.view" // dashboards, attendance, schedule, monitoring
  | "workforce.manage" // shifts, approvals, broadcasts, evaluations, tasks
  | "reports.view"
  | "privacy.manage"
  | "users.manage"
  | "audit.view"
  | "system.view"
  | "settings.system" // system-wide scanner policy
  | "demo.reset"
  | "self.view"; // signed-in basics

const GUARD: Permission[] = [
  "gate.scan",
  "gate.override",
  "logs.view",
  "vehicles.view",
  "self.view",
];

const SUPERVISOR: Permission[] = [
  ...GUARD,
  "vehicles.manage",
  "workers.view",
  "workers.manage",
  "workforce.view",
  "workforce.manage",
  "reports.view",
  "privacy.manage",
  "system.view",
];

const ALL: Permission[] = [
  ...SUPERVISOR,
  "logs.delete",
  "users.manage",
  "audit.view",
  "settings.system",
  "demo.reset",
];

const MATRIX: Record<AuthRole, ReadonlySet<Permission>> = {
  admin: new Set(ALL),
  supervisor: new Set(SUPERVISOR),
  guard: new Set(GUARD),
  staff: new Set<Permission>(["self.view", "workforce.view"]),
};

export function isRole(value: unknown): value is AuthRole {
  return typeof value === "string" && (ROLES as string[]).includes(value);
}

export function can(role: string | undefined | null, permission: Permission): boolean {
  if (!isRole(role)) return false;
  return MATRIX[role].has(permission);
}

/**
 * Which permission a /app page needs. Pages not listed need only a session.
 * Order matters: first prefix match wins.
 */
const PAGE_RULES: { prefix: string; permission: Permission }[] = [
  { prefix: "/app/users", permission: "users.manage" },
  { prefix: "/app/settings", permission: "self.view" },
  { prefix: "/app/audit", permission: "audit.view" },
  { prefix: "/app/system", permission: "system.view" },
  { prefix: "/app/gates", permission: "gate.scan" },
  { prefix: "/app/access-logs", permission: "logs.view" },
  { prefix: "/app/vehicles", permission: "vehicles.view" },
  { prefix: "/app/id-cards", permission: "workers.view" },
  { prefix: "/app/employees", permission: "workers.view" },
  { prefix: "/app/performance", permission: "workforce.manage" },
  { prefix: "/app/supervisor", permission: "workforce.manage" },
  { prefix: "/app/assignments", permission: "workforce.manage" },
  { prefix: "/app/reports", permission: "reports.view" },
  { prefix: "/app/attendance", permission: "workforce.view" },
  { prefix: "/app/schedule", permission: "workforce.view" },
  { prefix: "/app/dashboard", permission: "workforce.view" },
];

export function pagePermission(pathname: string): Permission | null {
  const rule = PAGE_RULES.find(
    (r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`),
  );
  return rule?.permission ?? null;
}

export function canOpenPage(role: string | undefined | null, pathname: string): boolean {
  const perm = pagePermission(pathname);
  return perm ? can(role, perm) : isRole(role);
}

/** Where a role lands after sign-in. */
export function homeFor(role: string | undefined | null): string {
  if (role === "guard") return "/app/gates";
  if (role === "staff") return "/app/schedule";
  return "/app/dashboard";
}
