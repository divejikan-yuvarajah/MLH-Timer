export type TimerPhase = "idle" | "prestart" | "running" | "paused" | "finished";

export type PausedFromPhase = "prestart" | "running";

export type WarningLevel =
  | "normal"
  | "warn30"
  | "warn10"
  | "warn5"
  | "critical60"
  | "final10"
  | "finished";

export interface TimerSettings {
  configuredDurationMs: number;
  prestartDurationMs: number;
  customTitle: string;
  soundEnabled: boolean;
  soundVolume: number;
  preferFullscreen: boolean;
  submissionUrl: string;
}

export interface ActiveAnnouncement {
  id: number;
  level: WarningLevel;
  headline: string;
  detail: string;
  expiresAtMs: number;
}

export interface TimerState {
  sessionId: string | null;
  isDemo: boolean;
  phase: TimerPhase;
  pausedFrom: PausedFromPhase | null;
  configuredDurationMs: number;
  effectiveDurationMs: number;
  prestartDurationMs: number;
  startAtMs: number | null;
  endAtMs: number | null;
  pausedRemainingMs: number | null;
  goOverlayUntilMs: number | null;
  announcedThresholds: WarningLevel[];
  activeAnnouncement: ActiveAnnouncement | null;
  announcementSeq: number;
  completionSoundPlayed: boolean;
  clockDiscontinuityWarning: string | null;
  settings: TimerSettings;
}

export interface Clock {
  now(): number;
  monotonicNow(): number;
}

export interface FormattedHMS {
  hours: string;
  minutes: string;
  seconds: string;
  formatted: string;
  totalSeconds: number;
}

export interface DerivedTimerView {
  phase: TimerPhase;
  prestartRemainingMs: number;
  prestartSeconds: number;
  competitionRemainingMs: number;
  displayRemainingMs: number;
  formatted: FormattedHMS;
  warningLevel: WarningLevel;
  isFinalTenSeconds: boolean;
  isGoOverlayVisible: boolean;
  progressPercent: number;
  effectiveDurationMs: number;
  canAdjustTime: boolean;
  statusLabel: string;
}

export type TimerAction =
  | {
      type: "UPDATE_SETTINGS";
      patch: Partial<TimerSettings>;
    }
  | {
      type: "START_SESSION";
      nowMs: number;
      sessionId: string;
      overrideSettings?: Partial<TimerSettings>;
      forceReplace?: boolean;
    }
  | {
      type: "START_DEMO";
      nowMs: number;
      sessionId: string;
      prestartDurationMs?: number;
      forceReplace?: boolean;
    }
  | {
      type: "TICK";
      nowMs: number;
    }
  | {
      type: "PAUSE";
      nowMs: number;
    }
  | {
      type: "RESUME";
      nowMs: number;
    }
  | {
      type: "ADJUST_TIME";
      deltaMs: number;
      nowMs: number;
    }
  | {
      type: "RESET_TO_IDLE";
    }
  | {
      type: "HYDRATE_SESSION";
      persisted: PersistedSessionRecord;
      nowMs: number;
    }
  | {
      type: "MARK_COMPLETION_SOUND_PLAYED";
    }
  | {
      type: "REPORT_CLOCK_DISCONTINUITY";
      message: string;
    }
  | {
      type: "DISMISS_CLOCK_WARNING";
    }
  | {
      type: "DISMISS_ANNOUNCEMENT";
    };

export interface PersistedSessionRecord {
  schemaVersion: number;
  sessionId: string | null;
  phase: TimerPhase;
  pausedFrom: PausedFromPhase | null;
  configuredDurationMs: number;
  effectiveDurationMs: number;
  prestartDurationMs: number;
  startAtMs: number | null;
  endAtMs: number | null;
  pausedRemainingMs: number | null;
  announcedThresholds: WarningLevel[];
  completionSoundPlayed: boolean;
  settings: TimerSettings;
  savedAtMs: number;
}
