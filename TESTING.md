# Testing

```bash
npm run typecheck
npm run lint
npm test          # vitest: attendance rules, fairness, scanner pipeline, roles, settings
npm run build
```

## Manual checks

1. Sign in as `guard@is-system.demo` / `guard123` → lands on the Gate console.
2. Type `AV-1003` and press Check → "Entry granted". Press again → "scanned moments ago".
3. Open Access logs, click the page background and scan with a USB scanner (or type
   `AV-1007` fast and press Enter) → a result card appears bottom-right.
4. Hold open GATE-01 → the reason dialog requires at least 5 characters; the action
   appears under Manual barrier actions and in the Audit log.
5. Sign in as admin → User accounts → deactivate the guard → the guard's next click
   returns to sign-in.
6. Employees → Edit someone → Status: Suspended → scanning their badge is refused.
7. Schedules → Add a shift that overlaps an existing one → it is flagged as a conflict.
8. ID cards & stickers → select employees → Print → A4 sheet with 8 cards.
