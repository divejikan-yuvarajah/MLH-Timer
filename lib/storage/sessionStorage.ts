import { EVENT_CONFIG } from "@/config/event";
import { validateSubmissionUrl } from "@/lib/timer/format";
import type {
  PausedFromPhase,
  PersistedSessionRecord,
  TimerPhase,
  TimerSettings,
  WarningLevel,
} from "@/lib/timer/types";

const VALID_PHASES: ReadonlySet<string> = new Set<TimerPhase>([
  "idle",
  "prestart",
  "running",
  "paused",
  "finished",
]);

const VALID_PAUSED_FROM: ReadonlySet<string> = new Set<PausedFromPhase>([
  "prestart",
  "running",
]);

const VALID_WARNINGS: ReadonlySet<string> = new Set<WarningLevel>([
  "normal",
  "warn30",
  "warn10",
  "warn5",
  "critical60",
  "final10",
  "finished",
]);

export interface StorageLoadResult {
  ok: boolean;
  data: PersistedSessionRecord | null;
  corrupted: boolean;
  storageUnavailable: boolean;
  errorMessage: string | null;
}

export interface StorageSaveResult {
  ok: boolean;
  storageUnavailable: boolean;
  errorMessage: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNonNeg(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isFinitePositive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isNullableFiniteNumber(value: unknown): value is number | null {
  return (
    value === null || (typeof value === "number" && Number.isFinite(value))
  );
}

function validateSettings(raw: unknown): TimerSettings | null {
  if (!isRecord(raw)) return null;

  const {
    configuredDurationMs,
    prestartDurationMs,
    customTitle,
    soundEnabled,
    soundVolume,
    preferFullscreen,
    submissionUrl,
  } = raw;

  if (!isFinitePositive(configuredDurationMs)) return null;
  if (
    !isFiniteNonNeg(prestartDurationMs) ||
    prestartDurationMs > EVENT_CONFIG.maxPrestartSeconds * 1000
  ) {
    return null;
  }
  if (typeof customTitle !== "string") return null;
  if (typeof soundEnabled !== "boolean") return null;
  if (typeof preferFullscreen !== "boolean") return null;
  if (typeof submissionUrl !== "string") return null;

  let normalizedVolume: number = EVENT_CONFIG.defaultSoundVolume;
  if (soundVolume !== undefined) {
    if (
      typeof soundVolume !== "number" ||
      !Number.isFinite(soundVolume) ||
      soundVolume < 0 ||
      soundVolume > 1
    ) {
      return null;
    }
    normalizedVolume = soundVolume;
  }

  const urlCheck = validateSubmissionUrl(submissionUrl);
  if (!urlCheck.valid) return null;

  return {
    configuredDurationMs,
    prestartDurationMs,
    customTitle: customTitle.slice(0, EVENT_CONFIG.maxCustomTitleLength),
    soundEnabled,
    soundVolume: normalizedVolume,
    preferFullscreen,
    submissionUrl: urlCheck.normalized,
  };
}

export function validatePersistedSession(
  raw: unknown
): PersistedSessionRecord | null {
  if (!isRecord(raw)) return null;
  if (raw.schemaVersion !== EVENT_CONFIG.storageSchemaVersion) return null;

  if (typeof raw.phase !== "string" || !VALID_PHASES.has(raw.phase)) {
    return null;
  }
  const phase = raw.phase as TimerPhase;

  const pausedFrom =
    raw.pausedFrom === null
      ? null
      : typeof raw.pausedFrom === "string" && VALID_PAUSED_FROM.has(raw.pausedFrom)
        ? (raw.pausedFrom as PausedFromPhase)
        : undefined;
  if (pausedFrom === undefined) return null;

  if (phase === "paused" && pausedFrom === null) return null;

  const sessionId =
    raw.sessionId === null
      ? null
      : typeof raw.sessionId === "string" && raw.sessionId.length > 0
        ? raw.sessionId
        : undefined;
  if (sessionId === undefined) return null;

  if (!isFinitePositive(raw.configuredDurationMs)) return null;
  if (!isFinitePositive(raw.effectiveDurationMs)) return null;
  if (!isFiniteNonNeg(raw.prestartDurationMs)) return null;

  if (!isNullableFiniteNumber(raw.startAtMs)) return null;
  if (!isNullableFiniteNumber(raw.endAtMs)) return null;
  if (!isNullableFiniteNumber(raw.pausedRemainingMs)) return null;

  if ((phase === "prestart" || phase === "running") && raw.endAtMs === null) {
    return null;
  }
  if (phase === "prestart" && raw.startAtMs === null) {
    return null;
  }
  if (phase === "paused" && raw.pausedRemainingMs === null) {
    return null;
  }

  if (!Array.isArray(raw.announcedThresholds)) return null;
  const announcedThresholds: WarningLevel[] = [];
  for (const item of raw.announcedThresholds) {
    if (typeof item !== "string" || !VALID_WARNINGS.has(item)) {
      return null;
    }
    announcedThresholds.push(item as WarningLevel);
  }

  if (typeof raw.completionSoundPlayed !== "boolean") return null;
  if (!isFiniteNonNeg(raw.savedAtMs)) return null;

  const settings = validateSettings(raw.settings);
  if (!settings) return null;

  return {
    schemaVersion: EVENT_CONFIG.storageSchemaVersion,
    sessionId,
    phase,
    pausedFrom,
    configuredDurationMs: raw.configuredDurationMs,
    effectiveDurationMs: raw.effectiveDurationMs,
    prestartDurationMs: raw.prestartDurationMs,
    startAtMs: raw.startAtMs,
    endAtMs: raw.endAtMs,
    pausedRemainingMs: raw.pausedRemainingMs,
    announcedThresholds,
    completionSoundPlayed: raw.completionSoundPlayed,
    settings,
    savedAtMs: raw.savedAtMs,
  };
}

export function loadPersistedSession(
  storage?: Pick<Storage, "getItem" | "removeItem">
): StorageLoadResult {
  let target: Pick<Storage, "getItem" | "removeItem">;
  try {
    target = storage ?? window.localStorage;
  } catch {
    return {
      ok: false,
      data: null,
      corrupted: false,
      storageUnavailable: true,
      errorMessage:
        "Browser local storage is unavailable. Timer will run in memory without refresh recovery.",
    };
  }

  let rawStr: string | null;
  try {
    rawStr = target.getItem(EVENT_CONFIG.storageKey);
  } catch {
    return {
      ok: false,
      data: null,
      corrupted: false,
      storageUnavailable: true,
      errorMessage:
        "Unable to read local storage. Refresh recovery is unavailable in this browser context.",
    };
  }

  if (rawStr === null) {
    return {
      ok: true,
      data: null,
      corrupted: false,
      storageUnavailable: false,
      errorMessage: null,
    };
  }

  try {
    const parsed: unknown = JSON.parse(rawStr);
    const validated = validatePersistedSession(parsed);
    if (!validated) {
      try {
        target.removeItem(EVENT_CONFIG.storageKey);
      } catch {
        // ignore cleanup failure
      }
      return {
        ok: false,
        data: null,
        corrupted: true,
        storageUnavailable: false,
        errorMessage:
          "Saved timer session data was invalid or from an incompatible version and has been cleared.",
      };
    }

    return {
      ok: true,
      data: validated,
      corrupted: false,
      storageUnavailable: false,
      errorMessage: null,
    };
  } catch {
    try {
      target.removeItem(EVENT_CONFIG.storageKey);
    } catch {
      // ignore cleanup failure
    }
    return {
      ok: false,
      data: null,
      corrupted: true,
      storageUnavailable: false,
      errorMessage:
        "Saved timer session data was corrupted and could not be restored. Starting fresh.",
    };
  }
}

export function savePersistedSession(
  record: PersistedSessionRecord,
  storage?: Pick<Storage, "setItem">
): StorageSaveResult {
  try {
    const target = storage ?? window.localStorage;
    target.setItem(EVENT_CONFIG.storageKey, JSON.stringify(record));
    return { ok: true, storageUnavailable: false, errorMessage: null };
  } catch {
    return {
      ok: false,
      storageUnavailable: true,
      errorMessage:
        "Unable to save session to browser storage. Timer continues in memory, but refresh recovery is unavailable.",
    };
  }
}

export function clearPersistedSession(
  storage?: Pick<Storage, "removeItem">
): void {
  try {
    const target = storage ?? window.localStorage;
    target.removeItem(EVENT_CONFIG.storageKey);
  } catch {
    // ignore storage errors
  }
}
