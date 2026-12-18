# DESIGN_RATIONALE — "The Tide Line" (AVEN · Baybayin Cove Resort)

## Core Visual Concept
Coastal resort work happens at the shifting boundary between land and sea. **The Tide Line** — a thin, hand-drawn, slightly wobbly shoreline mark — unifies the entire product: top scroll progress, DrawSVG section dividers, sidebar active mark, input focus underlines, and the glowing waterline around the 3D cove island.

## Palette & Contrast
- **Sun-Bleached Sand (`#EFE3CC`)** and **Foam (`#F8F5EE`)** serve as default light-mode canvas and paper surfaces (never sterile `#FFFFFF`).
- **Deep Tide (`#0B2A3A`)** and **Kelp (`#1E3B2F`)** anchor typography, tactile ledger plates, and dark mode.
- **Lagoon (`#1F7A8C`)** and **Reef Mint (`#7FC8B5`)** encode water depth and healthy on-duty status.
- **Coral (`#FF6B4A` / `#C73E20` AA ink)** is restrained to ≤5% of any screen for primary actions, late alerts, and conflict flags. Every status pairs color with a geometric shape (`● ▲ ◆ ■ ◐ ○`) and explicit label.

## Typography
- **Display:** `Fraunces` variable serif (`SOFT` + `WONK` axes) with tight leading and warm italic accents.
- **UI / Body:** `Instrument Sans` humanist sans-serif capped at comfortable editorial measure (`54–62ch`).
- **Data / Time:** `JetBrains Mono` with `tabular-nums` for shift times, payroll centavos (`₱184,642.50`), and geofence distances.

## Motion Philosophy
One easing family (`tide-in`, `tide-out`, `swell`, `snap`) and five strict durations (`120 / 240 / 480 / 900 / 1400 ms`). Public narrative pages carry the cinematic moments (GLSL ripple hero, The Dive, Day at the Resort horizontal sun arc, liquid wave transition), while operational app tables and dashboards stay crisp at ≤240 ms. `prefers-reduced-motion` disables 3D loops, parallax, and non-essential motion cleanly.
