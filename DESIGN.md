# Menty Design System (`DESIGN.md`)

Canonical visual, interaction, and product conventions for the Menty Academic Portal (Student, Mentor, and Dean interfaces).

---

## 1. Visual World & Color Tokens

Menty uses an **archival editorial** palette — warm charcoal in Dark Mode and warm stone paper in Light Mode.

### Brand Bans (Hard Constraints)
- **Zero purple** anywhere in UI chrome, accents, charts, or backend defaults.
- **Zero mint/neon-green chrome** (`#55B99B`, `#10b981`, `#22c55e`) on links, focus rings, card borders, or buttons.

### Core Surfaces & Ink (`src/styles/global.css`)

| Role | Dark Mode (`[data-theme="dark"]`) | Light Mode (`[data-theme="light"]`) |
|---|---|---|
| Ground (`--background-primary`) | `#171717` | `#F7F5F0` |
| Secondary surface (`--background-secondary`) | `#20201F` | `#EFECE6` |
| Card surface (`--card-background`) | `#242321` | `#FDFCF9` |
| Primary ink (`--text-primary`) | `#F1F0ED` | `#1C1917` |
| Secondary ink (`--text-secondary`) | `#96938D` | `#57534E` |
| Primary CTA (`--accent-primary`) | `#FFFFFF` (ink `#171717`) | `#1C1917` (ink `#F7F5F0`) |
| Link / Info (`--text-link`, `--status-info`) | `#D8AD60` (Editorial Ochre) | `#8C5E11` |
| Status Positive (`--status-success`) | `#C8B078` (Archival Stone-Gold) | `#6E5828` |
| Status Warning (`--status-warning`) | `#D8AD60` | `#92400E` |
| Status Danger (`--status-danger`) | `#D97962` (Warm Terracotta) | `#9A3412` |

### Data Visualization Palettes
- **Dean Cohort Treemap** (Tonal by School, WCAG AA ≥ 4.5:1):
  - BCA (Editorial Ochre): `#cfa34e` (`#171717` ink) / `#7c5e24` / `#563f18`
  - CSE (Warm Slate): `#4a5a6c` / `#364250` / `#262f3a`
  - ECE (Warm Stone): `#645e56` / `#4b4741` / `#35322e`
  - MBA (Muted Terracotta): `#a64d38` / `#7f3b2b` / `#59291e`
- **Student Focus Heatmap**: Warm Terracotta / Coral ramp (`ProductivityFocusHeatmap.jsx`).

---

## 2. Brand Identity & Typography

- **Logo Mark**: Tall condensed editorial Roman serif **`M`** (`MENTY_SERIF_M_PATH` in `src/components/common/MentyLogo.jsx`, synced to `src/workspace.html`, `index.html`, and `public/favicon.svg`) in pure monochrome.
- **Display Font**: `Instrument Serif` (Georgia fallback) for editorial greetings, login headline, and PDF briefs.
- **UI Body Font**: `IBM Plex Sans` (system sans fallback).
- **Mono / Telemetry Font**: `IBM Plex Mono` for section kickers, timestamps, and shortcuts.
- **Numeric Discipline**: All KPIs, percentages, timers, and table metrics must use `font-variant-numeric: tabular-nums`.
- **Canonical AI Product Name**: **`Menty Co-Pilot`** everywhere (never mix `Menty AI` or `Menty AI Co-Pilot`).
- **Timezone**: Strictly **IST (India Standard Time)** on all clocks and exported telemetry timestamps.

---

## 3. Motion & Interaction Standards

- **Never use `transition: all`**. Always transition explicit properties (`transform`, `opacity`, `background-color`, `border-color`, `color`).
- **Never animate from `scale(0)`** and **never use `ease-in`** on UI controls. Prefer `cubic-bezier(0.22, 1, 0.36, 1)` (`ease-out`) at `140–240ms`.
- **Press Feedback**: Interactive buttons scale subtly (`transform: scale(0.95–0.97)`) on `:active`.
- **Touch Hover Gating**: Gate `:hover` transforms/scales behind `@media (hover: hover) and (pointer: fine)`.
- **Reduced Motion**: Every animation/spring must honor `@media (prefers-reduced-motion: reduce)` and `<MotionConfig reducedMotion="user">`.
- **Theme State**: `applyMentyTheme()` in `src/app.js` is the single source of truth syncing `html[data-theme]`, `html.dark`, `html.light-mode`, `body.dark`, `body.light-mode`, and all `#themeToggleCheckbox` switches.

---

## 4. Accessibility & Resilience Floor

- **Focus Rings**: Never use `outline: none !important` on interactive controls. Provide a visible `:focus-visible` (or `:focus-within` on frameless input wrappers) ring using `var(--border-focus)`.
- **Keyboard Parity**: Draggable and resizable widgets (`WorldClockCard`, `AppleMusicFocusWidget`, `StudentHomeWidgets`, `ResizeArcHandle`) must support arrow-key nudging/resizing and `0`/`Escape` reset.
- **Mobile Drawers (`<= 720px`)**: Always pair fixed drawers with a clickable backdrop scrim, an explicit `×` close button, `Escape` dismiss, and focus return.
- **Destructive Actions**: Deleting notes, tasks, reminders, or widgets must provide an accessible Undo toast (`src/utils/undoToast.js`) rather than silent permanent deletion.
- **Viewport Safety**: Zero document-level horizontal overflow (`scrollWidth <= innerWidth`) at `390×844` mobile; radial orb fans clamp anchor coordinates inside the viewport.
