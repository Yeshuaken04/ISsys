# Design rationale — "Gatehouse"

The console is used by guards and supervisors through long shifts, often on a
gatehouse PC, so the interface favours legibility and clear signals over decoration.

- **Palette.** Cool slate surfaces (`#F3F5F7` page, `#FFFFFF` panels, `#14212B`
  sidebar), marine blue `#0A5C8A` for actions. Barrier-arm yellow `#F0B323` is the
  one signature colour, kept for the gate: the striped band, the scanner chip and
  the "Open barrier" buttons. Allowed / refused use green `#1E8E5A` and red `#C8372D`.
- **Type.** Public Sans for everything; IBM Plex Mono only for data that is read
  character by character — badge codes, plate numbers, RFID UIDs.
- **Verdicts first.** A scan result is shown in large type with a colour bar and an
  icon (never colour alone), and a sound cue, so a guard can read it from a step back.
- **Flat panels.** Hairline borders, no grain, no glass, no decorative motion.
  Motion is limited to things the user did (opening a dialog, moving a card).
