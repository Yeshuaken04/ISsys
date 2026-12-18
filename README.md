# IS SYSTEM — Coastal Resort Employee Management & Monitoring System

**Product:** IS SYSTEM · **Pilot client:** AVEN — Baybayin Cove Resort (`Sitio Dalampasigan, Brgy. Look`)
**Art Direction:** *The Tide Line* (editorial, salt-weathered, sun-bleached)

Merged build combining the attendance-system logic of `crems-attendance-website-development`
(fairness engine, domain rules, unit tests) with the richer coastal landing page and
workspace UI of `coastal-resort-management-landing-page` (AVEN branding, 3D zone map,
full app workspaces). Rebranded to **IS SYSTEM**; AVEN remains the fictional pilot resort.

## Run it — zero config, demo mode

```bash
npm install
npm run dev        # http://localhost:3000
```

No database, no env vars, no seed step. The app runs on a deterministic in-memory
demo store (`src/lib/data.ts`) seeded from `src/lib/seed-data.ts` — 40 fictional
employees, 6 zones, 30 days of attendance, shifts, tasks, evaluations, applicants,
broadcasts. All data is sample data.

| Script | Purpose |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm run lint` | ESLint |
| `npm test` | Vitest — attendance rules, conflict detection, fairness index, swap suggestions, scanner pipeline (`src/lib/logic.test.ts`, `src/lib/scanner.test.ts`) |

**Session auth:** `/app/*` requires a signed-in session (`src/lib/auth.ts`,
httpOnly cookie, 12 h expiry, salted SHA-256 demo accounts). Demo logins are
listed on `/login`: `admin@is-system.demo / admin123`,
`supervisor@is-system.demo / super123`, `peopleops@is-system.demo / ops123`.
Worker badge/PIN flows at `/m` stay session-free.

**Reset demo data:** `POST /api/reset` restores the deterministic seed (mutations
live in-memory for the server process lifetime).

## Data layer

`src/lib/data.ts` is the single adapter surface (`getOverview`, `recordPunch`,
`updateShiftStatus`, `approveAllPending`, `optimizeShifts`, `createBroadcast`,
`createWorker`, `updateCorrectionStatus`, `createCorrection`, `updateTaskStatus`,
`updateApplicantStage`, `createEvaluation`, `importWorkers`,
`submitRegistration`, `reviewRegistration`, `resetDemoData`). Every page and API
route consumes it, so a Postgres/Supabase adapter can replace the in-memory store
behind the same signatures later. `src/db/schema.ts` + `drizzle.config.json` are
kept for that future live mode but are **not required** to run.

Pure domain logic lives in `src/lib/domain.ts` (PH time helpers, shift defs,
`RULES`: 10-min grace, absent after 60 min, OT after 30 min past end, 10 h min
rest, 48 h weekly cap, 150 m geofence) and `src/lib/fairness.ts`
(`computeFairness` 50/20/20/10 weights, `checkConflicts`, `suggestSwaps` with
simulated team-index deltas). `src/lib/scanner.ts` ports the PUP Bataan capstone
scanner pipeline — `normalizeScan`, `validateBarcode`, `DedupeCache` (3 s
cooldown), `KeystrokeBurstDetector` (HID-vs-human ~35 ms inter-key),
`parseQrCredential` (`IS:`/`CREMS:`/`RFID:` payloads → `AV-####` codes) and
`AUTO_TOGGLE_MIN_MS` (10 s anti double-scan) — all enforced inside
`recordPunch` and unit-tested.

## Routes

- **Public:** `/` · `/about-impact` · `/pricing` · `/faq` · `/contact`
- **Auth:** `/login` · `/signup` (→ `/onboarding`) · `/forgot-password` · `/onboarding`
- **Worker:** `/worker` · `/m` (mobile app, device frame on desktop, PWA manifest)
- **App:** `/app/dashboard · attendance · schedule · shifts · assignments · employees (+/[id]) · directory · performance · monitoring · map · planning · recruitment · reports · inbox · assistant · billing · settings · portal · admin · hospitality · supervisor`
- **API:** `/api/overview` `/api/attendance` `/api/shifts` `/api/corrections` `/api/tasks` `/api/applicants` `/api/evaluations` `/api/broadcasts` `/api/workers` (+`/import` bulk onboarding) `/api/tips` `/api/swaps` (create/decide/copy-week) `/api/auth/*` `/api/registrations` `/api/privacy` `/api/health` `/api/reset`
- **System:** custom 404, `error.tsx`, `/offline`-style empty states

## Business rules

10-min grace · late after grace · absent if no clock-in 60 min after start · OT
starts 30 min after scheduled end and needs approval · 60-min meal + two 15-min
breaks · 150 m geofence (simulated) · 3 s per-worker scan dedupe + 10 s
anti-double-toggle on punches · QR/barcode/RFID credential payloads. Fairness
Index = 100 − normalized std. dev.
of the weighted load; swap suggestions are simulated against the real roster.

## How IS SYSTEM supports community and livelihood development

- **Fair shifts** — the Fairness Index makes weekend, holiday and night burdens
  visible and suggests concrete swaps, so no one quietly carries the worst hours.
- **Stable income** — attendance rules, correction requests and staffing forecasts
  mean fewer missed shifts and more predictable weekly pay; the portal shows hours
  in payslip style.
- **Local hiring** — worker records carry barangay/residency tags; planning and
  recruitment surface local-hire percentage and wages flowing to resident households.
- **Faster records** — contracts, certifications (with expiry warnings) and
  attendance are one click away instead of in a notebook.
- **Better service** — peak-season forecasts keep Hapunan Rush and the beach
  properly staffed, which brings guests back and keeps tourism income in the community.

*Academic project. All people and data are fictional sample data.*
