# TESTING — IS SYSTEM Verification Guide

## Automated & Build Gates
```bash
npm run typecheck     # tsc --noEmit (strict)
npm run lint          # eslint
npm test              # vitest — attendance rules, conflicts, fairness, swap suggestions
npm run build         # next build
```

## Demo Mode (default — no database)
`npm install && npm run dev` is fully self-contained. `src/lib/data.ts` seeds a
deterministic in-memory store (40 employees, 6 zones, 30 days attendance, shifts,
tasks, evaluations, applicants, broadcasts) from `src/lib/seed-data.ts`.

- `POST /api/reset` — restore the deterministic demo dataset.
- `GET /api/health` — `{ ok, mode: "demo", workers: 40 }`.
- `GET /api/overview` — full read model consumed by every page.
- Mutations: `POST /api/attendance` (geofenced punch), `PATCH /api/shifts`
  (`{action:"optimize"}` rebalance, `{action:"approve_all"}`, or `{id,status}`),
  `POST /api/corrections`, `PATCH /api/corrections`, `PATCH /api/tasks`,
  `PATCH /api/applicants`, `POST /api/evaluations`, `POST /api/broadcasts`,
  `POST /api/workers`.

A Postgres/Drizzle adapter can later replace the store behind the same function
signatures (`src/db/schema.ts` is retained for that purpose only — not required).

## Unit Tests (`src/lib/logic.test.ts`, ported from the CREMS logic build)
- 10-minute grace / late / absent-threshold classification
- Overtime only after 30 min past scheduled end
- 12-hour time formatting, Monday week-start
- Double-booking, <10 h rest gap, 48 h weekly cap conflict detection
- Fairness Index = 100 for equal loads, drops under skew, `suggestSwaps` improves it

## Verified Flows (manual / curl)
1. **Routes:** all public, auth, `/app/*`, `/m`, `/worker` return HTTP 200; unknown routes hit the custom 404.
2. **Punch:** `POST /api/attendance {workerCode:"AV-1001", pin:"1042"}` → clock-out of open punch, then clock-in returns `Naka-duty ka na!` with geofence distance; wrong PIN rejected.
3. **Fairness:** `/api/overview` → `fairness.index` ≈ 83.5 with 2 real simulated swap suggestions (part-time slack seeded deliberately).
4. **Rebalance:** `PATCH /api/shifts {"action":"optimize"}` → rebalances conflict/relief blocks across zones.
5. **Reports:** `/app/reports` generates real CSV & PDF downloads via `jspdf`.
6. **Assistant:** `/app/assistant` streams Taglish workforce insights from live store data.
