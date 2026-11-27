export interface DurationPreset {
  id: string;
  label: string;
  durationMs: number;
}

export const EVENT_CONFIG = {
  eventName: "MLH HACK DAY",
  eventYear: "2026",
  fullEventTitle: "MLH HACK DAY 2026",
  hostInstitution: "South Eastern University of Sri Lanka (SEUSL)",
  defaultSessionTitle: "HACKING IN PROGRESS",
  slogan: [
    { word: "IDEATE.", colorVar: "var(--red)" },
    { word: "BUILD.", colorVar: "var(--cyan)" },
    { word: "INNOVATE.", colorVar: "var(--yellow)" },
  ] as const,
  yearDigits: [
    { char: "2", colorVar: "var(--red)" },
    { char: "0", colorVar: "var(--cyan)" },
    { char: "2", colorVar: "var(--yellow)" },
    { char: "6", colorVar: "var(--white)" },
  ] as const,
  defaultDurationMs: 3 * 60 * 60 * 1000, // 03:00:00
  defaultPrestartSeconds: 10,
  defaultSoundVolume: 0.85,
  maxPrestartSeconds: 60,
  maxHours: 99,
  maxCustomTitleLength: 80,
  demoDurationMs: 30 * 1000, // 30-second rehearsal demo
  demoPrestartSeconds: 10,
  goOverlayDurationMs: 1100,
  warningBannerDurationMs: 6000,
  tickIntervalMs: 100,
  toolbarAutoHideMs: 4000,
  clockDiscontinuityThresholdMs: 5000,
  storageKey: "mlh-timer:v1",
  storageSchemaVersion: 1,
  syncChannelName: "mlh-timer:sync:v1",
} as const;

export const DURATION_PRESETS: readonly DurationPreset[] = [
  { id: "5m", label: "5 min", durationMs: 5 * 60 * 1000 },
  { id: "15m", label: "15 min", durationMs: 15 * 60 * 1000 },
  { id: "30m", label: "30 min", durationMs: 30 * 60 * 1000 },
  { id: "1h", label: "1 h", durationMs: 60 * 60 * 1000 },
  { id: "2h", label: "2 h", durationMs: 2 * 60 * 60 * 1000 },
  { id: "3h", label: "3 h", durationMs: 3 * 60 * 60 * 1000 },
  { id: "3h30m", label: "3 h 30 min", durationMs: (3 * 60 + 30) * 60 * 1000 },
  { id: "4h", label: "4 h", durationMs: 4 * 60 * 60 * 1000 },
] as const;

export const TIME_ADJUSTMENTS = [
  { label: "−5 min", deltaMs: -5 * 60 * 1000, ariaLabel: "Subtract 5 minutes" },
  { label: "−1 min", deltaMs: -60 * 1000, ariaLabel: "Subtract 1 minute" },
  { label: "+1 min", deltaMs: 60 * 1000, ariaLabel: "Add 1 minute" },
  { label: "+5 min", deltaMs: 5 * 60 * 1000, ariaLabel: "Add 5 minutes" },
] as const;

export const WARNING_THRESHOLDS_MS = {
  warn30: 30 * 60 * 1000,
  warn10: 10 * 60 * 1000,
  warn5: 5 * 60 * 1000,
  critical60: 60 * 1000,
  final10: 10 * 1000,
} as const;
