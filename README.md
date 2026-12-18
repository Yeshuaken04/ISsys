# IS SYSTEM — CREMS employee management + staff gate pass

**Pilot client:** AVEN Baybayin Cove Resort (fictional), Sitio Dalampasigan, Brgy. Look

IS SYSTEM is the Coastal Resort Employee Management and Monitoring System (CREMS)
from Chapter 6, combined with the gate-pass and barrier features of the PUP Bataan
capstone (`D:\CAPSTONE TANGINA`, used as a reference only — not modified).

## What the system does (Table 6.1 + gate)

| Requirement | Screen | What you can do |
| --- | --- | --- |
| Employee information management | **Employees** | Add, edit, suspend and search employees; assign RFID cards and PINs; bulk CSV import |
| Employee record accessibility | **Employees → 201 file** | Open one employee's record, attendance and evaluations |
| Attendance monitoring | **Attendance** | Live attendance list and history; gate scans clock people in and out automatically; supervisors can record a clock-in/out by hand; correction requests |
| Employee scheduling | **Schedules** | Add shifts, drag shifts between zones, approve, remove; overlap and rest-gap conflicts are flagged; fair-shift optimizer |
| Work assignment management | **Work assignments** | Assign tasks to employees by zone, priority and due time; move them To do → In progress → Done |
| Performance evaluation | **Performance** | Record and review evaluations (rating, punctuality, teamwork, guest care) |
| Workforce monitoring | **Dashboard** | Gate counts, on-duty, late and absent, attendance trend, fairness, zone coverage |
| Gate pass (capstone) | **Gate console** | USB scanner on every page, camera scanning, auto entry/exit, two barriers, manual open / hold open with a required reason |
| Gate records (capstone) | **Access logs** | Separate All / Entry / Exit views, search by name, code or plate, filters, CSV export, delete (admin) |
| Vehicles (capstone) | **Vehicle passes** | Issue, revoke, reactivate and delete plate passes; plates open the barrier for their owner |
| Printing (capstone `/barcode`) | **ID cards & stickers** | Print CR80 ID cards (8 per A4), vehicle stickers and single barcodes (real Code 128) |
| Reports (capstone) | **Reports** | Gate traffic today / 7 / 30 days, peak hour, passes per hour, CSV and print; attendance and workload CSV/PDF |
| Security (capstone) | **User accounts, Audit log, System monitor, Settings** | Roles, activation, password resets, full audit trail, health checks, scanner policy |

Left out on purpose (Chapter 6.4 limitations): employee self-service portal, payroll,
GPS location tracking, notifications/broadcasts, recruitment and marketing pages.

## Roles

| Role | Same as capstone | Can do |
| --- | --- | --- |
| Administrator | Super Admin | Everything, incl. user accounts, audit log, scanner policy, deleting logs |
| Supervisor | Admin | Employees, attendance, schedules, assignments, evaluations, vehicles, gate, reports |
| Gate guard | Guard | Gate console, manual barrier override, access logs, vehicle lookup |
| Staff | — | Read-only schedules and attendance |

Every API route checks the role on the server (`src/lib/guard.ts`, `src/lib/rbac.ts`).
Public sign-up is off: administrators create accounts in **User accounts**.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000
```

With no database configured it runs on sample data in memory, and the sign-in page
lists demo accounts:

- `admin@is-system.demo` / `admin123`
- `supervisor@is-system.demo` / `super123`
- `guard@is-system.demo` / `guard123`

## Environment variables (`.env.local`, and in Netlify)

| Variable | Needed for |
| --- | --- |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Keep data in Supabase instead of memory |
| `SESSION_SECRET` | Signs login cookies. Use a long random value in production (`openssl rand -hex 32`) |
| `GATE_API_SECRET` | Lets a gate controller / Raspberry Pi call the API with `Authorization: Bearer …` (16+ characters) |

### Database setup (Supabase → SQL Editor)

Run, in order:

1. `supabase/migrations/20251218000000_init.sql`
2. `supabase/migrations/20261218120000_gate_parity.sql` (RFID column, gate actions, scanner policy)

Only rows that changed are written after each action, one write at a time, so
simultaneous scans can't overwrite each other.

## Gate hardware API

- `POST /api/gate/scan` — `{ credential, gateCode?: "GATE-01"|"GATE-02", direction?: "auto"|"entry"|"exit" }`
  → `{ action: "OPEN" | "KEEP_CLOSED", reason, message, worker, vehicle }`
- `GET /api/gate/commands?gate=GATE-01&after=<id>` — manual open/hold/close commands
  to execute; also counts as the controller's heartbeat in System monitor.

Both accept the device secret header; the browser uses the signed-in session.

## Checks

```bash
npm run typecheck
npm run lint
npm test         # attendance rules, fairness, scanner pipeline, roles, settings
npm run build
```

*Academic project. All people and data are fictional sample data.*
