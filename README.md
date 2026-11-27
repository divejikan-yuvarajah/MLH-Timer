# MLH Hack Day 2026 — Official Event Countdown Timer

**Event:** MLH Hack Day 2026 · South Eastern University of Sri Lanka (SEUSL)  
**Display Target:** Responsive 16:9 broadcast stage (`1920 × 1080` reference; verified across `1280×720`, `1366×768`, `1920×1080`, `2560×1440`, `3840×2160`, `1024×768` 4:3 projectors, tablets, and mobile)  
**Stack:** Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 · GSAP + `@gsap/react` · Lucide React · Web Audio API · Local QRCode

---

## Core Flow

**Configure Duration (`03:00:00` default) → Start → 10-Second Cinematic Launch (`10..1`) → Non-Blocking `GO!` → Accurate Competition Timer (`HH:MM:SS`) → Warning Milestones (`30m / 10m / 5m / 1m`) → Final 10 Seconds (`10..1`) → `TIME'S UP!`**

---

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in Chrome, Edge, or Firefox.

### Production Run (Recommended for Event Day)

```bash
npm install
npm run build
npm run start
```

> **Offline Operation Note:** Once installed and built locally, the timer requires **no internet connection, external fonts, CDNs, or backend APIs** during normal operation. Keep the local `npm run start` server running on the organiser laptop throughout the event.

---

## Available Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start local development server |
| `npm run build` | Compile optimized production bundle |
| `npm run start` | Serve production build locally |
| `npm run typecheck` | Run strict TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint with Next.js Core Web Vitals & TypeScript rules |
| `npm test` | Run automated Vitest unit & state-machine test suite |
| `npm run test:watch` | Run Vitest in interactive watch mode |

---

## Key Features & Operational Safeguards

- **Authoritative Timestamp Engine (`lib/timer/reducer.ts`):** Remaining time is always derived from stored epoch deadlines (`startAtMs`, `endAtMs`) rather than decrementing a counter per interval. Tab suspension, background throttling, and sleep/wake recalculate immediately with zero drift.
- **Zero Pre-Start Deduction:** The 10-second cinematic launch sequence never consumes the configured competition duration. The competition clock begins at the exact scheduled end of launch (`startAtMs`) while `GO!` renders as a non-blocking overlay.
- **Warning Thresholds & Calm Running Display:**
  - `> 30 min`: White digits, cyan progress bar.
  - `≤ 30 min`: Yellow progress bar + one-time 30-minute banner.
  - `≤ 10 min`: Golden yellow accents + one-time 10-minute banner.
  - `≤ 5 min`: Red accents + one-time 5-minute banner.
  - `≤ 1 min`: Red timer digits + one-time final-minute banner.
  - `≤ 10 sec`: Dedicated full-screen Final Countdown (`10..1`) derived directly from `endAtMs`.
  - `00:00:00`: Terminal `TIME'S UP! / HACKING HAS ENDED` screen with optional locally generated submission QR code.
- **Organiser Controls & Safeguards:**
  - Pause/Resume in both launch and running phases (freezes exact remaining milliseconds).
  - Time adjustments (`−5 min`, `−1 min`, `+1 min`, `+5 min`) during running or paused competition time (disabled during launch; clamping to `0` finishes safely; adding time re-arms crossed thresholds).
  - Explicit confirmation modals (`<dialog>`) for Reset, Replace Session, and starting Demo over a live session.
  - Auto-hiding control toolbar after 4 seconds of pointer inactivity during presentation mode (restored on pointer move, focus, touch, or the bottom-right **Controls** pill).
- **30-Second Demo Rehearsal Mode:** Clearly tagged `DEMO REHEARSAL` and isolated from `localStorage` so it never overwrites a saved competition session.
- **Versioned Persistence & Tab Coordination (`lib/storage/sessionStorage.ts`, `hooks/useSession.ts`):**
  - Persists to `localStorage` under `mlh-timer:v1` on meaningful transitions with strict schema validation and safe fallback if storage is corrupted or unavailable.
  - Coordinates across multiple tabs via `BroadcastChannel` (`mlh-timer:sync:v1`) with a secondary-tab warning and **Take Over Control** button to prevent conflicting edits or duplicate audio.
- **Broadcast Web Audio Mastering Engine (`hooks/useAudio.ts`):** Synthesizes escalating high-clarity digital countdown tones (`10..1` with dramatic sub-bass + harmonic surge on `3..2..1`), a cinematic `GO!` launch ignition chord + energy sweep, distinct milestone chimes, urgent final-10s pulses, and a commanding `TIME'S UP!` finale—routed through a `DynamicsCompressorNode` + clarity EQ to prevent clipping on venue PA speakers. Includes live volume slider, mute toggle, and **Test Sound** preview button.
- **Official Local Brand Assets (`public/branding/`):** Uses authentic locally stored vector/high-res logos for **Major League Hacking (MLH)**, **Google Gemini**, and **South Eastern University of Sri Lanka (SEUSL)** with zero external network requests during event day.
- **Fullscreen & Screen Wake Lock (`hooks/useFullscreen.ts`, `hooks/useWakeLock.ts`):** Native Fullscreen API and Screen Wake Lock with automatic re-acquisition on visibility return and graceful degradation.
- **Reduced Motion & Accessibility:** Honors `prefers-reduced-motion: reduce`, uses native `<dialog>` modals, semantic landmarks, high-contrast `:focus-visible` outlines, and centralized `aria-live` regions that announce phase changes and major milestones without per-second spam.

---

## Keyboard Shortcuts

Global shortcuts are automatically ignored while typing in inputs, using modifier keys, or while a dialog is open. Native `Escape` fullscreen exit is never intercepted.

| Key | Action |
|---|---|
| `Space` | Pause / resume active timer (ignored when a button is focused) |
| `F` | Toggle fullscreen presentation mode |
| `R` | Open reset confirmation dialog |
| `M` | Mute / unmute sound cues |
| `E` | Open settings / edit duration dialog |
| `?` | Open shortcuts & organiser notes dialog |
| `Escape` | Close current dialog (or exit browser fullscreen) |

---

## Event-Day Organiser Checklist

1. **Display & Power:** Connect the laptop to the projector/LED wall (mirror or extended 16:9 display). Plug in AC power and disable automatic sleep/screensaver in OS settings as a backup to browser Screen Wake Lock.
2. **Start Local Server:** Run `npm run build && npm run start` and open `http://localhost:3000` in a single primary browser tab.
3. **Configure Session:** Select the official duration (default `03:00:00`), expand **Session Options** to verify the launch countdown (`10` sec), custom session title, and optional project submission URL for the completion QR code.
4. **Verify Audio:** Ensure laptop volume and PA audio output are unmuted, and leave **Sound Cues** checked.
5. **Rehearse:** Click **30s Demo** to test the full 10-second launch → `GO!` → running timer → final 10 seconds → `TIME'S UP!` + audio + QR code on the projector.
6. **Reset & Go Live:** Reset from the demo, enter fullscreen (`F` or **Auto Fullscreen**), verify the duration (`03:00:00`), and click **START COUNTDOWN** at the official start cue.

---

## Project Architecture

```text
app/
  layout.tsx            # Document metadata, viewport, local styling
  page.tsx              # Entry point rendering TimerApp
  globals.css           # Design tokens, typography, responsive clamp rules, dialog CSS
components/
  TimerApp.tsx          # Top-level state orchestrator, shortcuts, live regions, notices
  background/           # PosterBackground.tsx (poster-inspired responsive SVG/CSS + GSAP)
  branding/             # EventHeader.tsx (MLH HACK DAY 2026 + fallback), EventSlogan.tsx
  screens/              # SetupScreen, LaunchScreen, RunningScreen (incl. Final 10s), FinishedScreen
  timer/                # TimerDigits, CountdownRing, ProgressBar, WarningBanner, GoOverlay, SubmissionQr
  controls/             # OrganiserToolbar, NativeModal, ConfirmDialog, SettingsDialog, HelpDialog
  motion/               # gsapHelpers.ts
hooks/
  useTimer.ts           # Authoritative scheduler, monotonic discontinuity guard, audio sync
  useAudio.ts           # Web Audio synthesizer
  useFullscreen.ts      # Native Fullscreen API wrapper
  useWakeLock.ts        # Screen Wake Lock API wrapper
  useSession.ts         # BroadcastChannel single-controller tab coordination
  useReducedMotion.ts   # prefers-reduced-motion subscription
lib/
  timer/                # Pure reducer, types, formatting/validation, threshold engine
  storage/              # Versioned mlh-timer:v1 schema validation and safe persistence
config/
  event.ts              # Event title, presets, thresholds, timeouts, storage keys
  theme.ts              # Color & GSAP motion tokens
public/
  branding/             # Optional drop-in folder for authorised MLH & Gemini logo assets
tests/
  timer.test.ts         # Unit tests covering validation, state machine, 4-hour clock simulation
  storage.test.ts       # Unit tests covering persistence, corruption & quota handling
```

---

## Branding Assets & Known Limitations

- **Official Partner Logos (`public/branding/`):** Authentic local assets are bundled in `public/branding/` (`mlh-logo-white.svg`, `mlh-logo-color.svg`, `gemini-logo-dark.svg`, `gemini-logo.svg`, `gemini-icon.svg`, and `seusl-logo.png`) so logos render crisply offline with preserved official proportions and colours.
- **Local Wall-Clock Recovery:** Refresh recovery relies on local `localStorage` epoch deadlines (`Date.now()`). It is local to the browser/device (not cross-device synchronized). Manual OS clock adjustments across a reload will shift recovered remaining time; sudden in-session clock jumps (`> 5 s`) trigger a visible warning banner for the organiser.
- **Browser API Restrictions:** Fullscreen and Web Audio require a user gesture; Screen Wake Lock may be unavailable or restricted in some browsers or power-saving modes. In all cases the timer degrades gracefully and remains fully operational.
- **Verification Scope:** Automated tests include a simulated 4-hour run via an injected clock plus live browser rehearsal; this does not replace a physical 4-hour hardware soak test on the venue laptop/projector.
