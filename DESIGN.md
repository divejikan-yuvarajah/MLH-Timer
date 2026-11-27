# MLH Hack Day 2026 — Broadcast Design System (`DESIGN.md`)

**Event:** MLH Hack Day 2026 · South Eastern University of Sri Lanka (SEUSL)  
**Primary Display:** 16:9 Landscape Auditorium / Projector (`1920 × 1080` reference)  
**Supported Viewports:** `1280×720`, `1366×768`, `1920×1080`, `2560×1440`, `3840×2160`, `1024×768` (4:3), Tablet & Mobile

---

## 1. Visual Identity & Art Direction

The interface is designed as an **official live technology competition broadcast**, inspired by the MLH Hack Day 2026 poster and Swiss chronometer scoreboards—**never** a generic SaaS admin dashboard or neon sci-fi template.

- **Stage Contrast:** Deep navy broadcast canvas (`#03091F`) paired with **crisp pure-white (`#FFFFFF`) architectural digit modules** for maximum long-distance legibility from the back of an auditorium.
- **Hierarchy:** The time readout owns the stage (80–90% width for `HH:MM:SS`, 60–70% height for `10..1`). Event branding, status indicators, and progress telemetry frame the top and bottom edges cleanly without competing with the clock.
- **Intentional Negative Space:** Perimeter corners carry crisp geometric accents derived directly from the poster. The central corridor remains completely free of decorative clutter.

---

## 2. Official Event Colour Palette

Every colour maps strictly to the MLH Hack Day 2026 poster tokens, plus high-contrast ink tones calibrated for white scoreboard surfaces.

| Token | HEX | Role |
|---|---|---|
| `--navy-950` | `#03091F` | Primary broadcast stage background & high-contrast ink on white cards |
| `--navy-800` | `#06164A` | Secondary architectural panels, control dock, progress track |
| `--cyan` | `#00C9EF` | Active running state, progress fill, upper-left / lower-right poster geometry |
| `--blue` | `#0066FF` | Primary interactive accents and secondary geometric bevels |
| `--red` | `#FF1035` | Critical time (`≤ 5 min` / `≤ 1 min`), final countdown, completion headline, top-right poster accent |
| `--red-ink` | `#D60B2C` | High-contrast crimson digits on pure white scoreboard cards (≥ 5.5:1) |
| `--yellow` | `#FFDF00` | Warning thresholds (`≤ 30 min` / `≤ 10 min`), pause indicator, lower-left poster accent |
| `--amber-ink` | `#9A6700` | High-contrast gold-amber digits on pure white scoreboard cards (≥ 5.2:1) |
| `--white` | `#FFFFFF` | Pure scoreboard card surfaces, primary headings, launch numerals |
| `--muted` | `#8498B8` | Secondary labels, inactive metadata, subtle structural hairlines |

**Strict Restrictions:**
- No purple, pink, or unrelated green accents.
- No neon `text-shadow` or `box-shadow` glow halos.
- No glassmorphism (`backdrop-filter: blur`) over busy backgrounds.

---

## 3. Typography System

Zero external CDN or Google Fonts dependencies; local geometric display and tabular-numeral stacks guarantee offline reliability.

- **Display (`--font-display`):** `"Bahnschrift", "Segoe UI Variable Display", "DIN Alternate", system-ui, sans-serif` — used for `MLH HACK DAY 2026`, `GET READY`, `GO!`, `TIME'S UP!`, and unit labels (`HOURS`, `MINUTES`, `SECONDS`).
- **Timer (`--font-timer`):** `"Bahnschrift", "JetBrains Mono", "Cascadia Mono", "Consolas", ui-monospace, monospace` with `font-variant-numeric: tabular-nums lining-nums` and `font-feature-settings: "tnum" 1, "lnum" 1, "zero" 1` so digits never shift horizontally as seconds tick.
- **Scale Rules (Fluid `clamp()`):**
  - **Main Timer (`HH:MM:SS`):** `clamp(4.5rem, min(22.5vw, 45dvh), 32rem)`, `line-height: 0.84`.
  - **10-Second Launch / Final 10s:** `clamp(12.5rem, min(52vw, 68dvh), 50rem)`, `line-height: 0.8`.
  - **Event Lockup (Broadcast Bar):** `clamp(1rem, 1.8vw, 1.75rem)`.
  - **Unit Labels (`HOURS`/`MINUTES`/`SECONDS`):** `clamp(0.7rem, 1.15vw, 1.1rem)`, uppercase, `0.28em` tracking.

---

## 4. Spacing & Responsive Layout Rules

- **Viewport Lock:** Active presentation states (`prestart`, `running`, `paused`, `finished`) lock to `100dvh` (`overflow: hidden`) with zero browser scrollbars. Setup mode allows vertical scroll only on narrow mobile viewports.
- **Safe Margins:** `padding-inline: clamp(1rem, 3.2vw, 4rem)` and `padding-block: clamp(0.75rem, 2.4vh, 2rem)` keep all content inside projector overscan zones.
- **Toolbar Clearance:** Bottom footers in presentation views reserve clear space above the floating organiser dock so progress bars and slogans are never obscured when controls are revealed.
- **Non-Distorted Corner Geometry:** Poster corner ribbons render in aspect-preserving corner SVGs (`preserveAspectRatio="xMinYMin meet"`, etc.) rather than stretched full-screen SVGs, preventing oval circles or warped angles on 4:3 or ultrawide displays.

---

## 5. Component Design Rules

- **Scoreboard Digit Modules (`TimerDigits`):** Flat, crisp `#FFFFFF` surface, `border-radius: 16px–24px`, sharp `4px` top state-indicator bar (solid colour, no multi-stop rainbow gradients), subtle `1px` architectural midpoint rule, and deep-navy `#03091F` numerals (shifting to `#9A6700` at `≤ 10m` and `#D60B2C` at `≤ 1m`).
- **Broadcast Header (`EventHeader`):** Authentic local partner logos placed directly on the dark navy stage separated by crisp `1px` vertical dividers—no artificial pill wrappers around brand marks.
- **Controls & Native Dialogs:** Solid, high-contrast buttons with ≥ 44 px touch targets, visible `:focus-visible` cyan outlines, and native `<dialog>` modals (`showModal()`, `overscroll-behavior: contain`, `autoFocus` on Cancel for destructive confirmations).
- **Progress Bar:** Clean flat `8px` track (`#06164A`) with solid state-coloured fill (`scaleX` transform, no neon glow) and crisp tabular percentage + local scheduled end time.

---

## 6. Official Branding Requirements

All brand marks are stored locally in `public/branding/` with zero network requests:

- **Major League Hacking (MLH):** `public/branding/mlh-logo-white.svg` (official white SVG for dark backgrounds).
- **Google Gemini:** `public/branding/gemini-logo-dark.svg` (official 2025 full-colour sparkle + white wordmark SVG).
- **SEUSL:** `public/branding/seusl-logo.png` (official crest rendered inside a clean circular white badge to preserve original dark line-art).
- **Event Lockup:** `MLH HACK DAY` in `#FFFFFF` followed by `2` (`#FF1035`), `0` (`#00C9EF`), `2` (`#FFDF00`), `6` (`#FFFFFF`).
- **Slogan:** `IDEATE.` (`#FF1035`) `BUILD.` (`#00C9EF`) `INNOVATE.` (`#FFDF00`).

---

## 7. Animation & Audio Principles

- **Authoritative Separation:** GSAP and Web Audio consume derived timer state; they never own or delay authoritative epoch timestamps (`startAtMs`, `endAtMs`).
- **Restrained Broadcast Motion:**
  - Animate `transform` and `opacity` only (compositor-friendly, 60 FPS target).
  - Calm running clock: normal `HH:MM:SS` ticks do not bounce or flash.
  - Controlled `10..1` digit reveals (`scale 0.82 → 1.0`, crisp exit fade) synchronized with Web Audio ticks; stale tweens killed immediately on tick/pause/reset.
  - `GO!` and `TIME'S UP!` use crisp geometric accent-bar wipes and typographic reveals—no confetti particles or screen-shaking flashes.
  - Full `prefers-reduced-motion: reduce` support across all CSS and GSAP animations.
- **Audio:** High-frequency, unique horror-thriller FM waterphone + cavern reverb Web Audio engine with soft-clipping limiter, live volume slider, mute toggle, and speaker soundcheck.

---

## 8. Explicit Anti-Slop Restrictions

1. **No neon glow halos** (`drop-shadow`, blurred radial aura divs behind digits, glowing text shadows).
2. **No gradient-button clichés** or nested card-inside-card borders.
3. **No confetti/sparkle particle bursts** on completion screens.
4. **No busy looping laser/data-packet background distractions** during a 3–4 hour competition.
5. **No stretched aspect-ratio SVGs** (`preserveAspectRatio="none"` on geometric art).
6. **No fabricated or text-placeholder logos** when authentic assets are available.
7. **No dead code, unused tokens, or duplicated countdown view markup.**
