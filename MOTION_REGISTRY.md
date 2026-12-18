# MOTION_REGISTRY — IS SYSTEM ("The Tide Line")

Canonical tokens live in `src/lib/motion.ts` (`tide-in`, `tide-out`, `swell`, `snap` via GSAP `CustomEase`; strict duration scale `120 / 240 / 480 / 900 / 1400 ms`).

| Category | Pattern Implemented | Page / Component | File Path | Seat |
|---|---|---|---|---|
| Hero Sections | GLSL cursor-ripple water + low-poly lighthouse + Fraunces split headline + scrambling counter | Landing `/` | `src/components/landing/HeroSection.tsx`, `src/components/three/CoastalScene.tsx` | 3D + Creative Dev |
| Navigation | Shrink-on-scroll sticky bar, Features mega-menu, Tide Line active mark, full-screen staggered mobile drawer | Global public | `src/components/landing/Navbar.tsx` | Art Director + Creative Dev |
| Footers | Hand-drawn wave SVG edge, giant AVEN editorial wordmark, back-to-top | Public pages | `src/components/landing/CoastalFooter.tsx` | Art Director |
| Page Transitions | WebGL liquid displacement wave-curtain shader wipe (Deep Tide → Lagoon → Sand → Coral) | Public routes | `src/components/motion/PageTransition.tsx` | 3D + Creative Dev |
| Scroll Patterns | Top Tide Line scroll progress bar, **The Dive** sky→shore→underwater color-grade shift with bubbles, **A Day at the Resort** pinned horizontal story | `/` | `src/components/motion/TideLine.tsx`, `src/components/landing/TheDiveSection.tsx`, `src/components/landing/DayAtResortSection.tsx` | Creative Dev |
| Text & Typography | GSAP SplitText word/char reveals, scrambling live counter (`1,287`), marquee ticker, italic Fraunces accents | `/`, `/app/dashboard` | `src/components/motion/Reveal.tsx`, `src/components/motion/TideLine.tsx`, `src/components/motion/Marquee.tsx` | Creative Dev |
| SVG Motion | DrawSVG sun arc on scroll, DrawSVG wobbly Tide Line dividers, MorphSVG geofence radar boundary | `/`, `/m`, `/worker` | `src/components/landing/DayAtResortSection.tsx`, `src/components/motion/TideLine.tsx`, `src/components/motion/GeofenceRadar.tsx` | Creative Dev |
| Flip Layouts | GSAP Flip grid↔table attendance layout switcher, department/status filters, Fairness Rebalance animation | `/app/attendance`, `/app/schedule`, `/` | `src/components/workspaces/LiveAttendanceWorkspace.tsx`, `src/components/workspaces/ShiftBuilderKanban.tsx`, `src/components/landing/EditorialSections.tsx` | Creative Dev |
| Drag & Throw | GSAP Draggable + InertiaPlugin shift assignment cards with conflict highlight, Slide-to-Clock-In wave slider | `/app/schedule`, `/m` | `src/components/workspaces/ShiftBuilderKanban.tsx`, `src/components/worker/SwipeAttendanceCard.tsx` | Creative Dev |
| Interactive 3D | Clickable 6-zone Baybayin Cove buoy map (Beach, Pool, Kitchen, Rooms, Boats, Gate) with orbit & live telemetry | `/app/monitoring` | `src/components/three/ResortZone3DMap.tsx`, `src/components/three/Island.tsx` | 3D Engineer |
| Smooth Scroll | Global Lenis smooth scroll synced through `gsap.ticker` with `prefers-reduced-motion` guard | Global | `src/components/motion/SmoothScroll.tsx` | Creative Dev |
| App Shells & Sidebars | Collapsible Tide Line icon rail, resort branch switcher, `Cmd/Ctrl+K` Command Palette, EN/FIL + Sand/Deep-Tide toggles | `/app/*` | `src/components/app/AppShell.tsx` | Design Systems + Product Eng |
| Mobile PWA & Gestures | Desktop device frame + full-bleed mobile `/m`, Slide-to-Clock-In with haptic vibrate, bottom tab bar, draggable ID bottom sheet | `/m`, `/worker` | `src/app/m/page.tsx`, `src/components/worker/WorkerApp.tsx`, `src/components/worker/SwipeAttendanceCard.tsx` | Product Eng + Creative Dev |
