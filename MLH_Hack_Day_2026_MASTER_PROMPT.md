# MLH Hack Day 2026 — Master Development Prompt

**Project:** Cinematic Event Countdown Timer  
**Event:** MLH Hack Day 2026 · South Eastern University of Sri Lanka (SEUSL)  
**Version:** 2.0 — Implementation specification  
**Primary display:** 16:9 landscape, 1920 × 1080 design reference  
**Stack:** Next.js · React · TypeScript · Tailwind CSS · GSAP

> Instruction to the coding agent: Treat this document as the implementation specification. Build a complete, functional, locally runnable application, not a mockup. The attached event poster is the visual reference. Prioritise reliable timing, projector readability and polished motion. Implement, test and document the project; do not stop at a design proposal.

## 1. Product objective

Build a premium, event-branded competition timer for an organiser operating a laptop connected to a projector or large LED display. The experience should feel like an official technology event broadcast: bold typography, precise motion, modern technical graphics, minimal distractions and dependable controls.

The core flow is:

**Configure duration → Start → 10-second cinematic countdown → GO! → Accurate competition timer → Final 10 seconds → TIME'S UP!**

The organiser can pause, resume, adjust the time, reset and switch to fullscreen. The app must remain stable during a continuous three-to-four-hour competition. No internet connection should be required for normal timer operation once the local app and its assets are loaded.

## 2. Technology and implementation constraints

- Next.js App Router, React and TypeScript in strict mode.
- Tailwind CSS and CSS custom properties for design tokens, responsive layout and base styling.
- GSAP and `@gsap/react` for animation timelines, component transitions and SVG motion.
- Lucide React for functional control icons.
- Native Fullscreen, Web Audio, Screen Wake Lock and localStorage APIs with feature detection.
- SVG and CSS for original, scalable event graphics. Prefer local assets and fonts.
- No backend, authentication, database, paid API or AI model is required for this timer.
- Keep dependencies minimal and use mutually compatible versions. Preserve an existing project's package manager and conventions; otherwise use npm and commit the lockfile.
- Browser-only APIs must be accessed on the client after mounting. Avoid hydration mismatches and React Strict Mode side effects.

If starting from an existing repository, inspect it first, preserve unrelated files and integrate cleanly. Do not overwrite unrelated work or use destructive Git operations. If starting from an empty repository, scaffold a suitable Next.js project.

## 3. Visual identity — poster-inspired design system

Use `MLH Hack Day 2026 Tech Wallpaper(1).png` (or the supplied equivalent) as the main visual reference. Its wide composition, deep navy background, cyan circuitry, angular red/blue/yellow corner graphics and bold multicoloured year define the brand. Do not stretch the entire poster behind the timer; recreate the background language in responsive SVG/CSS so the text remains readable.

### 3.1 Colour tokens

| Token | HEX | Intended use |
|---|---|---|
| `--navy-950` | `#03091F` | Main background |
| `--navy-800` | `#06164A` | Background depth and secondary surfaces |
| `--cyan` | `#00C9EF` | Active state, progress, circuit details |
| `--blue` | `#0066FF` | Interactive and geometric accents |
| `--red` | `#FF1035` | Critical time and completion |
| `--yellow` | `#FFDF00` | Warning states |
| `--white` | `#FFFFFF` | Main text and digits |
| `--muted` | `#8498B8` | Secondary labels |

Use the palette consistently. Avoid unrelated purple, pink or green accents, excessive glow and generic glassmorphism. Use deep, restrained gradients only where they support the poster's dimensional feel.

### 3.2 Branding

- Event name: **MLH HACK DAY 2026**.
- Render the year with red `2`, cyan `0`, yellow `2` and white `6`, matching the poster.
- Slogan: **IDEATE. BUILD. INNOVATE.**, in red, cyan and yellow respectively.
- Use provided, authorised MLH and Gemini logo assets if available, preserving proportions and clear space. If only the poster is available, use a clean text-only branding fallback until separate assets are supplied; do not fabricate official logos or require network downloads.
- Keep branding smaller than the timer during the running state.

### 3.3 Typography and components

Use a bold, locally available display sans-serif for event headings and a highly readable, tabular-numeral typeface for the timer. Prefer local font files with a dependable system fallback. Digits must have stable widths, including colons. Avoid overly thin, condensed or decorative digits that are difficult to read from a distance.

Design reusable components with consistent spacing, subtle borders, clear focus rings and restrained corner radii. Large event graphics should remain outside the central content region. No generic admin dashboard, sidebar or stock timer template.

## 4. Display and responsive requirements

The design reference is a **1920 × 1080 (16:9)** composition; the app is responsive, not fixed to that pixel size.

Support 1280 × 720, 1366 × 768, 1920 × 1080, 2560 × 1440 and 3840 × 2160, as well as tablets and mobile. Also handle non-16:9 projectors (e.g. 1024 × 768) without clipping. Use viewport-aware sizing, CSS `clamp()`, container dimensions and safe-area padding. Avoid browser scrollbar appearance during presentation mode. Configuration may scroll on small mobile screens when needed.

- Use the full visible viewport (`100dvh` with fallback) in presentation mode.
- Keep meaningful content inside approximately 4–6% safe margins on widescreen projectors.
- Maintain a clean central timer zone, using approximately 75–85% of available width as a visual starting point for large digits; adapt to available height and width, not fixed font sizes.
- Preserve the poster's widescreen visual composition while allowing other aspect ratios to reflow naturally.
- All controls and text must remain usable at ordinary browser zoom. Fullscreen must never depend on the browser granting the request.
- Do not scale a raster screenshot of a UI. Build actual DOM components and responsive SVG graphics.

## 5. Screen flow and state model

Use an explicit reducer or finite state machine with these authoritative phases:

| Phase | Purpose |
|---|---|
| `idle` | Configure duration and settings |
| `prestart` | Ten-second launch sequence |
| `running` | Competition clock is active |
| `paused` | Exact remaining time is frozen |
| `finished` | Timer expired; completion screen remains visible |

`GO`, warning levels and the final ten seconds are **derived presentation states**, not separate timing engines. A paused session records the phase it paused from. Define valid transitions, reject invalid/repeated actions, and ensure the finished state is terminal until an explicit reset or new-session action.

## 6. Screen 01 — Timer configuration

Create a premium setup screen with the event identity, a central duration editor, presets and a prominent Start Countdown button. Use a compact organiser-friendly panel, not a complex form.

- Hours / minutes / seconds: large numeric inputs, clear labels and leading-zero formatting where appropriate.
- Default duration: **03:00:00**.
- Presets: 5 min, 15 min, 30 min, 1 h, 2 h, 3 h, 3 h 30 min and 4 h.
- Pre-start duration: 10 seconds by default; allow 0 (skip) or an integer up to 60 seconds. The default experience must always show 10, 9, ..., 1.
- Optional custom timer title (e.g. HACKING IN PROGRESS, PITCH SESSION).
- Sound on/off and fullscreen preference.
- Prominent button: **START COUNTDOWN**.
- Secondary option: a clearly labelled **30-second demo** for rehearsal; starting demo must require confirmation if a live session exists. Demo mode must be visibly labelled and must not overwrite the saved competition session.

Validate integers: hours 0–99, minutes and seconds 0–59; reject blank, negative, fractional, nonnumeric, out-of-range and total-zero values. Support a clear validation message. Starting via keyboard must follow the same validation as clicking the button. Disable duplicate Start actions immediately.

## 7. Screen 02 — Cinematic launch countdown

On Start, transition away from configuration and reveal **GET READY** above one enormous, centered numeral.

Sequence: **10 → 9 → 8 → 7 → 6 → 5 → 4 → 3 → 2 → 1 → GO!**

Each numeral appears for its correct remaining second, accompanied by a GSAP entrance and exit. Use a precise, broadcast-style composition:

- Scale from approximately 0.82 to 1.0, with a restrained opacity reveal and optional small Y translation.
- Animate a thin circular countdown ring using SVG stroke or a progress transform.
- Give the final three seconds stronger colour and motion, without flashes or shaking.
- Numerals 10–4: white/cyan; 3–2: golden yellow; 1: red.
- Optional original countdown beeps, played once per displayed second; do not replay missed beeps after tab suspension.
- At the scheduled start instant, reveal **GO! / LET THE HACKING BEGIN** with a confident GSAP text reveal. Show it for roughly 0.8–1.2 seconds as a non-blocking overlay.

**Critical:** The competition clock begins at the scheduled end of the pre-start countdown, not at the end of the GO animation. The pre-start seconds do not consume the configured competition duration. If a browser tab is delayed, render the current correct phase rather than replaying outdated frames.

## 8. Screen 03 — Main competition timer

Create a full-screen, projector-first timer, centred and visually dominant.

- Top: MLH/Gemini branding when assets are available, event name, optional custom title and active status dot with **HACKING IN PROGRESS**.
- Middle: massive `HH:MM:SS` digits. Each digit group has stable dimensions. Place HOURS, MINUTES and SECONDS underneath the correct groups.
- Bottom: thin progress bar showing remaining time, remaining percentage and the event slogan. Optional deadline display using local time, clearly distinguished from the countdown.
- Preserve visual alignment as digits change from `03:00:00` to `02:59:59` and eventually `00:00:00`.
- Keep normal second changes calm: no repeated large bounce, full-screen pulse or expensive effects for three hours. The main timer may use a subtle crossfade or no transition.
- Hide organiser controls after inactivity during presentation mode; never hide the time itself.

Progress percentage = remaining duration / effective session duration, clamped between 0% and 100%. Keep effective session duration consistent when the organiser adds or subtracts time; changes must be immediately reflected and documented.

## 9. Warning levels and announcements

Select the most urgent applicable level. Warning levels affect status text, timer accents and progress; the central timer stays readable at all times.

| Remaining time | Visual treatment |
|---|---|
| More than 30 minutes | White digits, cyan progress and calm background |
| 30 minutes or less | Yellow progress; brief 30-minute reminder on crossing |
| 10 minutes or less | Golden yellow highlights; 10-minute reminder |
| 5 minutes or less | Red accents; 5-minute reminder |
| 1 minute or less | Red timer and restrained warning indicator |
| 10 seconds or less | Final cinematic countdown |
| Zero | Finished state |

Show threshold announcements once when crossed in a running session, not on every render. When a short preset starts below several thresholds, initialise the correct visual level without dumping old announcements. After a jump or return from background, show only the most relevant current warning, not a queue of stale messages. Time adjustments may re-arm future thresholds when appropriate. Pausing suspends announcements and audio. Make warnings understandable through text as well as colour.

## 10. Pause, resume and time adjustments

Allow the organiser to pause either pre-start or running time. On pause, capture exact remaining milliseconds, display **PAUSED**, freeze the progress and stop scheduled warning/audio effects. Retain readable time digits.

On resume, recompute the relevant deadline from the frozen duration; do not create a second interval. If pausing pre-start, resume the remaining launch sequence without shortening the competition duration.

Time adjustments are allowed during running/paused competition time:

- Add or subtract one minute or five minutes.
- Clamp at zero and finish immediately if subtraction exhausts the remaining duration.
- Update the effective duration and deadline consistently; preserve elapsed time where applicable.
- Disallow or confirm adjustments during launch; document the chosen behaviour (recommended: disable adjustments until competition starts).
- Never silently replace a live session. Require explicit confirmation for reset, replacing the duration or entering demo mode from an active session.

## 11. Screen 05 — Final ten seconds

When authoritative remaining time reaches ten seconds, display a visually distinct final countdown with a huge `10 ... 1` numeral, red/yellow accents, circular progress and optional beeps. Use the same motion vocabulary as the pre-start sequence but clearly label **FINAL COUNTDOWN / SUBMIT YOUR PROJECTS** to avoid confusion.

Never create a second countdown duration. All visuals derive from the existing competition deadline. Do not show obsolete digits after tab suspension, pausing or time adjustments. Finish at zero without adding animation time.

## 12. Screen 06 — Completion

At zero, transition once into a powerful completion screen:

**TIME'S UP!**  
**HACKING HAS ENDED**  
Stop development and submit your project.  
**00:00:00**

Use an elegant headline reveal, red/cyan/yellow accent lines, a brief optional completion tone and restrained one-time particles if they do not obscure the message. Finish with **THANK YOU, INNOVATORS!**. Leave this screen visible until the organiser resets or starts a new session.

Optional event-specific enhancement: allow the organiser to provide a project submission URL and show its QR code on completion. Generate locally using a small QR library only if implementing this feature. Display the URL or accessible label and avoid inventing the submission link. If no link is configured, omit the QR section entirely. This is an optional extension, not a blocker for the core timer.

## 13. GSAP motion specification

GSAP is the animation engine, not the authoritative clock. Use `useGSAP` or scoped GSAP contexts with correct cleanup, including React Strict Mode mount/unmount cycles.

| Motion | Suggested duration | Easing / direction |
|---|---|---|
| Setup to launch | 0.35–0.5 s | `power3.inOut`, fade/translate |
| Countdown digit entry | 0.25–0.4 s | `expo.out` or `power3.out`, scale/opacity |
| Countdown digit exit | 0.15–0.25 s | `power2.in`, slight scale/fade |
| GO overlay | 0.8–1.2 s total | Short text reveal; never blocks the clock |
| Warning banner | 0.25–0.4 s in/out | `power2.out`, non-obstructive |
| Pause/resume | 0.2–0.35 s | Subtle opacity/status transition |
| Completion | 0.6–1.2 s | Headline reveal and one-time accent motion |
| Ambient circuitry | Slow, low amplitude | `sine.inOut`, sparse movement |

Cancel or replace stale digit tweens on a phase/second change; never queue obsolete animations. Animate transforms and opacity where practical. Avoid full-screen blur, heavy filters, rapid flashes, excessive particles and permanent layout animations. Use GSAP for deliberate transitions and SVG accents; ordinary digits do not need to animate every second. Support `prefers-reduced-motion` by replacing dramatic scale/particle effects with simple fades or immediate updates while keeping all timing semantics unchanged.

## 14. Background visual system

Design original scalable SVG/CSS geometry inspired by the supplied poster:

- Deep navy base with restrained layered blue planes.
- Angular cyan/blue upper-left and lower-right corner ribbons.
- Red top-right accent and fine diagonal linework.
- Golden yellow lower-left corner accent.
- Thin circuit paths, occasional small nodes and sparse dot matrices.
- Subtle depth and low-frequency ambient light movement.

Keep decoration behind content (`pointer-events: none`, `aria-hidden`), avoid interfering with readability, and use a reduced-motion/static variant. Prefer a few strong graphical elements over noisy sci-fi effects.

## 15. Organiser control toolbar

Provide a discreet, accessible toolbar with clear labels or tooltips:

- Pause / Resume
- Reset (confirmation)
- Edit Duration / Settings (confirmation if replacing session)
- +1 min, +5 min, −1 min, −5 min
- Sound on/off
- Fullscreen / Exit fullscreen
- Help / keyboard shortcuts

Auto-hide controls after roughly 3–5 seconds of pointer inactivity in presentation mode. Restore them on pointer movement, keyboard focus or touch. Never hide a focused control or open dialog. Provide a visible control affordance for touch users. Control actions must be debounced or state-guarded where duplicate actions would be harmful.

Use accessible buttons, labelled inputs, clear focus states, keyboard-trappable confirmation dialogs and sensible focus restoration. Do not require fullscreen for timer operation. If fullscreen fails or is unsupported, show a small notice and continue in normal viewport mode.

## 16. Keyboard shortcuts

| Key | Action |
|---|---|
| Space | Pause / resume active timer |
| F | Toggle fullscreen |
| R | Open reset confirmation |
| M | Toggle sound |
| E | Open settings |
| Escape | Close current dialog/panel where appropriate |

Ignore global shortcuts when typing, using an editable element, interacting with a dialog or using modifier keys. Do not intercept native Escape fullscreen behaviour. Avoid triggering both a focused button and the global Space handler. Display shortcut help on request.

## 17. Authoritative timer engine

Use timestamp-derived remaining time rather than decrementing a counter per `setInterval`. Store millisecond values; display `Math.ceil(remainingMs / 1000)` while active and zero at expiry. Update the screen on a lightweight tick (e.g. 100–250 ms, with rendering only when needed); optional progress interpolation must never change the actual deadline.

### 17.1 Deadline model

```ts
// Conceptual logic — adapt into a pure, tested timer module.
const startAt = now + prestartDurationMs;
const endAt = startAt + configuredDurationMs;
const prestartRemaining = Math.max(0, startAt - now);
const competitionRemaining = Math.max(0, endAt - now);
```

- Before `startAt`, display launch seconds and preserve the full competition duration.
- At or after `startAt`, transition to running using the already-established `endAt`.
- At or after `endAt`, transition to finished even if no intermediate tick occurred.
- During pause, store exact remaining milliseconds and paused phase; no countdown occurs while paused.
- Resume derives a new deadline from the frozen remainder. For paused pre-start, derive both start and end deadlines again.
- Use one scheduler and one source of truth for phases and remaining time. GSAP consumes state rather than writing authoritative time.
- Handle page visibility changes, focus, delayed ticks and sleep/wake by recalculating immediately. Do not emit stale beeps or repeated completion events.
- Prefer a monotonic clock for in-session elapsed measurement where practical, paired with persisted epoch deadlines for refresh recovery. Explicitly document that manual system clock changes or clock corrections across reload can affect offline wall-clock recovery; do not claim server-grade synchronisation without a server. If a substantial clock discontinuity is detected, warn the organiser instead of silently altering the deadline.

Inject a clock abstraction into pure timing functions so tests can simulate long intervals instantly. Guard invalid states, duplicate starts and negative durations.

## 18. Persistence and recovery

Use a versioned, validated localStorage session record with a namespaced key (e.g. `mlh-timer:v1`). Store the minimum state needed to recover accurately:

- Schema version and session ID.
- Configured/effective duration in milliseconds.
- Current phase and paused-from phase.
- Scheduled start/end epoch timestamps and paused remainder.
- Relevant warning/completion flags.
- Preferences: sound, custom title, pre-start duration and optional submission URL.

Persist meaningful transitions and settings changes, not every render or animation frame. Restore only after client hydration. On refresh, derive the correct phase and remaining time from stored deadlines. Expired sessions restore directly to the finished screen without replaying the completion sound. A paused session remains paused. A pre-start session resumes the correct launch or running phase depending on elapsed time. Invalid/corrupted data falls back safely to setup with a notice.

Handle storage unavailable/quota/security errors gracefully. Keep the timer functional in memory and warn that refresh recovery is unavailable. Avoid conflicting edits across tabs: implement a lightweight single-controller policy or a clear secondary-tab warning with an explicit takeover mechanism. Never allow two active audio sources in normal use. Document that browser storage is local to the device/browser and is not cross-device synchronisation.

## 19. Audio, fullscreen and display reliability

Use original, lightweight Web Audio tones for optional pre-start ticks, GO, significant warnings, final ticks and completion. Do not depend on external media. Unlock audio from the organiser's user interaction, handle autoplay denial, and provide a mute button. Audio must never control timer accuracy. Cancel stale audio on pause/reset; play a completion tone at most once for a live session, not on restoring an already finished one.

Use the Fullscreen API via explicit user interaction; listen for fullscreen changes so the UI stays consistent. Request Screen Wake Lock when active and visible where supported, release it when no longer needed, and reacquire on visibility changes if appropriate. If unsupported or denied, continue normally and recommend the organiser disable automatic sleep manually.

## 20. Suggested architecture

Use feature-oriented modular structure, adapting to the repository's existing conventions.

```text
app/
  layout.tsx
  page.tsx
  globals.css
components/
  branding/         # Event header, logo assets, slogan
  background/       # Poster-inspired scalable geometry
  screens/          # Setup, launch, running, finished
  timer/            # Digits, ring, progress, warning indicator
  controls/         # Toolbar, settings and confirmation dialog
  motion/           # Reusable GSAP animation helpers
hooks/
  useTimer.ts
  useAudio.ts
  useFullscreen.ts
  useWakeLock.ts
  useSession.ts
lib/
  timer/            # Pure reducer, clock, formatting, thresholds
  storage/          # Schema validation and persistence
config/
  event.ts          # Event title, defaults, presets, thresholds
  theme.ts          # Colour/motion tokens if needed
public/
  branding/         # Provided authorised assets and visual reference
  fonts/            # Local licensed fonts if supplied
tests/             # Unit and integration/browser tests
README.md
```

Keep presentation components separate from timing, persistence and audio logic. Prefer explicit TypeScript types, predictable reducer actions and small focused utilities. Do not put the whole implementation into `app/page.tsx`. Centralise configuration rather than scattering magic numbers or colours throughout the codebase.

## 21. Performance, accessibility and resilience

- Stable during a continuous 3–4-hour run, with no duplicate intervals, timeline leaks, unbounded arrays or repeated listener registration.
- Target smooth animations on typical laptops; avoid expensive always-on effects and unnecessary React re-renders. Stop ambient motion when hidden or in reduced-motion mode.
- Ensure sufficient contrast, large readable digits, semantic headings, labelled controls, visible focus and keyboard operation.
- Screen readers should receive meaningful phase changes and major warnings, not an intrusive live announcement every second.
- No external font, CDN or API dependency during normal timer operation. Local production server must remain running; this is not a promise of offline reload on an arbitrary remote deployment.
- Use safe input validation and avoid exposing personal data or secrets. No credentials are needed.

## 22. Implementation order

1. Inspect repository and poster assets; scaffold/prepare the project and design tokens.
2. Implement the pure timer reducer, timestamp calculations, formatting and unit tests first.
3. Build the responsive visual layout and state-specific screens with real components.
4. Add launch/final countdown sequences, GO, warning and completion GSAP motion.
5. Implement organiser controls, audio, fullscreen, wake lock and keyboard shortcuts.
6. Add versioned persistence, recovery and duplicate-session safeguards.
7. Implement optional demo/QR extensions only after the core works.
8. Run automated tests, production build, type checking and linting; verify visual behaviour at target resolutions.
9. Fix discovered problems, write README and provide a concise delivery report.

Do not substitute a plan for implementation. Make reasonable design decisions when details are unspecified, and document them. Do not claim tests passed unless they were actually run.

## 23. Acceptance tests and quality gates

### Timing and state

- [ ] Default duration is 03:00:00; all presets set correct durations.
- [ ] Invalid and zero inputs cannot start; valid custom durations work.
- [ ] A standard launch displays 10 through 1, then GO; the configured competition duration is not reduced by pre-start time.
- [ ] A skipped pre-start starts immediately; short/custom pre-start works.
- [ ] Repeated Start presses create only one session/scheduler.
- [ ] Pausing in pre-start and running freezes exact remaining time; resuming is correct.
- [ ] Adding/subtracting time updates deadline and progress; subtracting past zero finishes safely.
- [ ] Simulated multi-minute tick delay and background return yield the correct time, not accumulated drift.
- [ ] Reload during pre-start, running, paused and finished restores the correct phase.
- [ ] Expiry happens once; time never becomes negative; GO/final animations do not delay expiry.
- [ ] Corrupt/unavailable storage is handled without crashing.
- [ ] Test a simulated 4-hour run using an injected/fake clock, plus a real short-duration rehearsal.

### UI, motion and operations

- [ ] Poster-inspired branding and colour scheme are consistent across every screen.
- [ ] Layout is readable and unclipped at 1280×720, 1366×768, 1920×1080, 2560×1440, 3840×2160 and a 4:3 display; mobile setup remains usable.
- [ ] Timer groups and colons remain aligned during digit changes.
- [ ] GSAP sequences clean up correctly on rapid reset/pause/resume and unmount.
- [ ] Warning levels follow thresholds without repeated or stale announcements.
- [ ] Final 10 seconds derive from the real deadline and finish at zero.
- [ ] Fullscreen, mute, keyboard shortcuts and hidden toolbar work; unsupported APIs degrade gracefully.
- [ ] Reduced-motion mode retains all functionality.
- [ ] Reset/replacement actions require confirmation; cancellation preserves the session.
- [ ] If demo mode is implemented, it cannot overwrite live competition state.
- [ ] If QR is implemented, it is generated only from the organiser-provided URL and can be scanned at display size.

### Engineering

- [ ] `npm install` (or documented equivalent) succeeds.
- [ ] `npm run dev` starts the application.
- [ ] `npm run build` succeeds.
- [ ] Type checking, linting and automated tests pass using the scripts defined in `package.json`.
- [ ] Browser console shows no relevant runtime errors or hydration warnings.
- [ ] README includes setup, operation, rehearsal, troubleshooting and limitations.

Use a suitable test runner for pure timer/reducer tests and a browser tool such as Playwright for key flows and screenshots if available. Capture setup, launch, running and completion states. Report unexecuted checks explicitly; a simulated four-hour test is not equivalent to a measured four-hour hardware soak test.

## 24. Final deliverables

Deliver complete source code and configuration, reusable components, local branding/assets or a documented fallback, GSAP animations, responsive presentation UI, accurate timer engine, organiser controls, persistence, audio/fullscreen support, automated tests and README.

The standard local commands should be:

```bash
npm install
npm run dev
npm run build
```

Document all additional scripts (test, lint, typecheck) and the exact commands for running them. Include a short event-day checklist: connect projector, open app, select correct duration, verify sound, enter fullscreen, disable sleep if necessary, rehearse with a short timer, reset and start the actual session.

At completion, return a concise report covering:

- Implemented features and key architectural decisions.
- Files created/changed.
- Tests and commands actually executed, with results.
- Any missing branding assets, optional features, browser limitations or unresolved issues.
- Exact local startup and event operation instructions.

**Definition of done:** A real, working Next.js application that looks and feels like the MLH Hack Day 2026 poster, fills the presentation screen cleanly, launches with a cinematic ten-second GSAP countdown, runs accurately for the configured duration, recovers safely after refresh, and clearly announces the end of the competition. Visual quality and operational reliability are equally important.
