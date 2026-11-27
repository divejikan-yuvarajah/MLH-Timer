import { EVENT_CONFIG } from "@/config/event";
import { calculateProgressPercent, formatHMS, msToDisplaySeconds } from "./format";
import {
  evaluateThresholdCrossing,
  getInitialAnnouncedThresholds,
  getWarningLevel,
  getWarningStatusText,
  rearmThresholdsAfterAdjustment,
} from "./thresholds";
import type {
  Clock,
  DerivedTimerView,
  PersistedSessionRecord,
  TimerAction,
  TimerSettings,
  TimerState,
} from "./types";

export const browserClock: Clock = {
  now: () => Date.now(),
  monotonicNow: () =>
    typeof performance !== "undefined" && typeof performance.now === "function"
      ? performance.now()
      : Date.now(),
};

export function createDefaultSettings(): TimerSettings {
  return {
    configuredDurationMs: EVENT_CONFIG.defaultDurationMs,
    prestartDurationMs: EVENT_CONFIG.defaultPrestartSeconds * 1000,
    customTitle: EVENT_CONFIG.defaultSessionTitle,
    soundEnabled: true,
    soundVolume: EVENT_CONFIG.defaultSoundVolume,
    preferFullscreen: false,
    submissionUrl: "",
  };
}

export function createInitialTimerState(
  initialSettings?: Partial<TimerSettings>
): TimerState {
  const settings: TimerSettings = {
    ...createDefaultSettings(),
    ...initialSettings,
  };
  return {
    sessionId: null,
    isDemo: false,
    phase: "idle",
    pausedFrom: null,
    configuredDurationMs: settings.configuredDurationMs,
    effectiveDurationMs: settings.configuredDurationMs,
    prestartDurationMs: settings.prestartDurationMs,
    startAtMs: null,
    endAtMs: null,
    pausedRemainingMs: null,
    goOverlayUntilMs: null,
    announcedThresholds: [],
    activeAnnouncement: null,
    announcementSeq: 0,
    completionSoundPlayed: false,
    clockDiscontinuityWarning: null,
    settings,
  };
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function resolveRunningTick(state: TimerState, nowMs: number): TimerState {
  const endAtMs = state.endAtMs ?? nowMs;
  const remainingMs = clampNonNegative(endAtMs - nowMs);

  // Clear expired announcement banner
  const activeAnnouncement =
    state.activeAnnouncement && nowMs < state.activeAnnouncement.expiresAtMs
      ? state.activeAnnouncement
      : null;

  // Clear expired GO overlay
  const goOverlayUntilMs =
    state.goOverlayUntilMs !== null && nowMs < state.goOverlayUntilMs
      ? state.goOverlayUntilMs
      : null;

  if (remainingMs <= 0) {
    return {
      ...state,
      phase: "finished",
      pausedFrom: null,
      pausedRemainingMs: null,
      goOverlayUntilMs: null,
      activeAnnouncement: null,
    };
  }

  const { nextAnnounced, triggered } = evaluateThresholdCrossing(
    state.announcedThresholds,
    remainingMs
  );

  if (triggered) {
    const nextSeq = state.announcementSeq + 1;
    return {
      ...state,
      goOverlayUntilMs,
      announcedThresholds: nextAnnounced,
      announcementSeq: nextSeq,
      activeAnnouncement: {
        id: nextSeq,
        level: triggered.level,
        headline: triggered.headline,
        detail: triggered.detail,
        expiresAtMs: nowMs + EVENT_CONFIG.warningBannerDurationMs,
      },
    };
  }

  // Avoid creating a new object if nothing changed
  if (
    activeAnnouncement === state.activeAnnouncement &&
    goOverlayUntilMs === state.goOverlayUntilMs &&
    nextAnnounced.length === state.announcedThresholds.length
  ) {
    return state;
  }

  return {
    ...state,
    goOverlayUntilMs,
    announcedThresholds: nextAnnounced,
    activeAnnouncement,
  };
}

export function timerReducer(state: TimerState, action: TimerAction): TimerState {
  switch (action.type) {
    case "UPDATE_SETTINGS": {
      const nextSettings: TimerSettings = {
        ...state.settings,
        ...action.patch,
      };
      if (state.phase === "idle") {
        return {
          ...state,
          configuredDurationMs: nextSettings.configuredDurationMs,
          effectiveDurationMs: nextSettings.configuredDurationMs,
          prestartDurationMs: nextSettings.prestartDurationMs,
          settings: nextSettings,
        };
      }
      return {
        ...state,
        settings: nextSettings,
      };
    }

    case "START_SESSION": {
      // Guard against duplicate starts unless forceReplace is explicitly confirmed
      if (state.phase !== "idle" && !action.forceReplace) {
        return state;
      }

      const mergedSettings: TimerSettings = {
        ...state.settings,
        ...action.overrideSettings,
      };

      const configuredDurationMs = Math.floor(mergedSettings.configuredDurationMs);
      const prestartDurationMs = Math.max(
        0,
        Math.floor(mergedSettings.prestartDurationMs)
      );

      if (!Number.isFinite(configuredDurationMs) || configuredDurationMs <= 0) {
        return state;
      }

      const startAtMs = action.nowMs + prestartDurationMs;
      const endAtMs = startAtMs + configuredDurationMs;
      const announcedThresholds =
        getInitialAnnouncedThresholds(configuredDurationMs);

      if (prestartDurationMs === 0) {
        return {
          ...state,
          sessionId: action.sessionId,
          isDemo: false,
          phase: "running",
          pausedFrom: null,
          configuredDurationMs,
          effectiveDurationMs: configuredDurationMs,
          prestartDurationMs: 0,
          startAtMs,
          endAtMs,
          pausedRemainingMs: null,
          goOverlayUntilMs: startAtMs + EVENT_CONFIG.goOverlayDurationMs,
          announcedThresholds,
          activeAnnouncement: null,
          completionSoundPlayed: false,
          clockDiscontinuityWarning: null,
          settings: mergedSettings,
        };
      }

      return {
        ...state,
        sessionId: action.sessionId,
        isDemo: false,
        phase: "prestart",
        pausedFrom: null,
        configuredDurationMs,
        effectiveDurationMs: configuredDurationMs,
        prestartDurationMs,
        startAtMs,
        endAtMs,
        pausedRemainingMs: null,
        goOverlayUntilMs: null,
        announcedThresholds,
        activeAnnouncement: null,
        completionSoundPlayed: false,
        clockDiscontinuityWarning: null,
        settings: mergedSettings,
      };
    }

    case "START_DEMO": {
      if (state.phase !== "idle" && !action.forceReplace) {
        return state;
      }

      const demoDurationMs = EVENT_CONFIG.demoDurationMs;
      const demoPrestartMs =
        action.prestartDurationMs !== undefined
          ? Math.max(0, Math.floor(action.prestartDurationMs))
          : state.settings.prestartDurationMs === 0
            ? 0
            : EVENT_CONFIG.demoPrestartSeconds * 1000;

      const startAtMs = action.nowMs + demoPrestartMs;
      const endAtMs = startAtMs + demoDurationMs;
      const announcedThresholds = getInitialAnnouncedThresholds(demoDurationMs);

      return {
        ...state,
        sessionId: action.sessionId,
        isDemo: true,
        phase: demoPrestartMs === 0 ? "running" : "prestart",
        pausedFrom: null,
        configuredDurationMs: demoDurationMs,
        effectiveDurationMs: demoDurationMs,
        prestartDurationMs: demoPrestartMs,
        startAtMs,
        endAtMs,
        pausedRemainingMs: null,
        goOverlayUntilMs:
          demoPrestartMs === 0
            ? startAtMs + EVENT_CONFIG.goOverlayDurationMs
            : null,
        announcedThresholds,
        activeAnnouncement: null,
        completionSoundPlayed: false,
        clockDiscontinuityWarning: null,
      };
    }

    case "TICK": {
      if (state.phase === "idle" || state.phase === "paused" || state.phase === "finished") {
        return state;
      }

      if (state.phase === "prestart") {
        const startAtMs = state.startAtMs ?? action.nowMs;
        const endAtMs = state.endAtMs ?? startAtMs + state.effectiveDurationMs;

        // If tab was suspended past the entire competition, go straight to finished
        if (action.nowMs >= endAtMs) {
          return {
            ...state,
            phase: "finished",
            pausedFrom: null,
            pausedRemainingMs: null,
            goOverlayUntilMs: null,
            activeAnnouncement: null,
          };
        }

        // Transition to running at or after scheduled startAtMs
        if (action.nowMs >= startAtMs) {
          // Only show GO overlay if we're still within the GO window from startAtMs
          const goUntil = startAtMs + EVENT_CONFIG.goOverlayDurationMs;
          const transitioned: TimerState = {
            ...state,
            phase: "running",
            goOverlayUntilMs: action.nowMs < goUntil ? goUntil : null,
          };
          return resolveRunningTick(transitioned, action.nowMs);
        }

        return state;
      }

      // phase === "running"
      return resolveRunningTick(state, action.nowMs);
    }

    case "PAUSE": {
      if (state.phase !== "prestart" && state.phase !== "running") {
        return state;
      }

      if (state.phase === "prestart") {
        const startAtMs = state.startAtMs ?? action.nowMs;
        const endAtMs = state.endAtMs ?? startAtMs + state.effectiveDurationMs;

        // Edge case: pause triggered right after prestart actually finished
        if (action.nowMs >= endAtMs) {
          return {
            ...state,
            phase: "finished",
            pausedFrom: null,
            pausedRemainingMs: null,
            goOverlayUntilMs: null,
            activeAnnouncement: null,
          };
        }
        if (action.nowMs >= startAtMs) {
          const remainingCompetition = clampNonNegative(endAtMs - action.nowMs);
          return {
            ...state,
            phase: "paused",
            pausedFrom: "running",
            pausedRemainingMs: remainingCompetition,
            goOverlayUntilMs: null,
            activeAnnouncement: null,
          };
        }

        const remainingPrestart = clampNonNegative(startAtMs - action.nowMs);
        return {
          ...state,
          phase: "paused",
          pausedFrom: "prestart",
          pausedRemainingMs: remainingPrestart,
          goOverlayUntilMs: null,
          activeAnnouncement: null,
        };
      }

      // phase === "running"
      const endAtMs = state.endAtMs ?? action.nowMs;
      const remainingMs = clampNonNegative(endAtMs - action.nowMs);
      if (remainingMs <= 0) {
        return {
          ...state,
          phase: "finished",
          pausedFrom: null,
          pausedRemainingMs: null,
          goOverlayUntilMs: null,
          activeAnnouncement: null,
        };
      }

      return {
        ...state,
        phase: "paused",
        pausedFrom: "running",
        pausedRemainingMs: remainingMs,
        goOverlayUntilMs: null,
        activeAnnouncement: null,
      };
    }

    case "RESUME": {
      if (state.phase !== "paused" || state.pausedFrom === null) {
        return state;
      }

      const frozenMs = clampNonNegative(state.pausedRemainingMs ?? 0);

      if (state.pausedFrom === "prestart") {
        const newStartAtMs = action.nowMs + frozenMs;
        const newEndAtMs = newStartAtMs + state.effectiveDurationMs;
        if (frozenMs <= 0) {
          return {
            ...state,
            phase: "running",
            pausedFrom: null,
            startAtMs: action.nowMs,
            endAtMs: newEndAtMs,
            pausedRemainingMs: null,
            goOverlayUntilMs: action.nowMs + EVENT_CONFIG.goOverlayDurationMs,
          };
        }
        return {
          ...state,
          phase: "prestart",
          pausedFrom: null,
          startAtMs: newStartAtMs,
          endAtMs: newEndAtMs,
          pausedRemainingMs: null,
        };
      }

      // pausedFrom === "running"
      if (frozenMs <= 0) {
        return {
          ...state,
          phase: "finished",
          pausedFrom: null,
          pausedRemainingMs: null,
        };
      }

      return {
        ...state,
        phase: "running",
        pausedFrom: null,
        endAtMs: action.nowMs + frozenMs,
        pausedRemainingMs: null,
      };
    }

    case "ADJUST_TIME": {
      // Disallowed during idle, prestart, paused-from-prestart, or finished
      const isRunning = state.phase === "running";
      const isPausedRunning =
        state.phase === "paused" && state.pausedFrom === "running";

      if (!isRunning && !isPausedRunning) {
        return state;
      }

      const deltaMs = Math.trunc(action.deltaMs);
      if (!Number.isFinite(deltaMs) || deltaMs === 0) {
        return state;
      }

      const currentRemaining = isRunning
        ? clampNonNegative((state.endAtMs ?? action.nowMs) - action.nowMs)
        : clampNonNegative(state.pausedRemainingMs ?? 0);

      const nextRemaining = clampNonNegative(currentRemaining + deltaMs);

      // Preserve elapsed time consistently: effectiveDuration = elapsed + nextRemaining
      const elapsedMs = Math.max(0, state.effectiveDurationMs - currentRemaining);
      const nextEffectiveDurationMs = Math.max(1000, elapsedMs + nextRemaining);

      if (nextRemaining <= 0) {
        return {
          ...state,
          phase: "finished",
          pausedFrom: null,
          effectiveDurationMs: nextEffectiveDurationMs,
          endAtMs: action.nowMs,
          pausedRemainingMs: null,
          goOverlayUntilMs: null,
          activeAnnouncement: null,
        };
      }

      const nextAnnounced = rearmThresholdsAfterAdjustment(
        state.announcedThresholds,
        nextRemaining
      );

      if (isRunning) {
        return {
          ...state,
          effectiveDurationMs: nextEffectiveDurationMs,
          endAtMs: action.nowMs + nextRemaining,
          announcedThresholds: nextAnnounced,
        };
      }

      // isPausedRunning
      return {
        ...state,
        effectiveDurationMs: nextEffectiveDurationMs,
        pausedRemainingMs: nextRemaining,
        announcedThresholds: nextAnnounced,
      };
    }

    case "RESET_TO_IDLE": {
      return {
        ...state,
        sessionId: null,
        isDemo: false,
        phase: "idle",
        pausedFrom: null,
        configuredDurationMs: state.settings.configuredDurationMs,
        effectiveDurationMs: state.settings.configuredDurationMs,
        prestartDurationMs: state.settings.prestartDurationMs,
        startAtMs: null,
        endAtMs: null,
        pausedRemainingMs: null,
        goOverlayUntilMs: null,
        announcedThresholds: [],
        activeAnnouncement: null,
        completionSoundPlayed: false,
        clockDiscontinuityWarning: null,
      };
    }

    case "HYDRATE_SESSION": {
      const p = action.persisted;
      const base: TimerState = {
        sessionId: p.sessionId,
        isDemo: false,
        phase: p.phase,
        pausedFrom: p.pausedFrom,
        configuredDurationMs: p.configuredDurationMs,
        effectiveDurationMs: p.effectiveDurationMs,
        prestartDurationMs: p.prestartDurationMs,
        startAtMs: p.startAtMs,
        endAtMs: p.endAtMs,
        pausedRemainingMs: p.pausedRemainingMs,
        goOverlayUntilMs: null,
        announcedThresholds: p.announcedThresholds,
        activeAnnouncement: null,
        announcementSeq: 0,
        completionSoundPlayed: p.completionSoundPlayed,
        clockDiscontinuityWarning: null,
        settings: p.settings,
      };

      if (p.phase === "idle" || p.phase === "paused") {
        return base;
      }

      if (p.phase === "finished") {
        // Never replay completion sound on refresh of already-finished session
        return {
          ...base,
          completionSoundPlayed: true,
        };
      }

      // Running or prestart: derive exact phase at action.nowMs
      const endAtMs = p.endAtMs ?? action.nowMs;
      const startAtMs = p.startAtMs ?? action.nowMs;

      if (action.nowMs >= endAtMs) {
        // Expired while closed/reloading: restore directly to finished without replaying sound
        return {
          ...base,
          phase: "finished",
          pausedFrom: null,
          pausedRemainingMs: null,
          completionSoundPlayed: true,
        };
      }

      if (p.phase === "prestart" && action.nowMs < startAtMs) {
        return base;
      }

      // Running (either originally running, or prestart elapsed during reload)
      const remainingMs = clampNonNegative(endAtMs - action.nowMs);
      const { nextAnnounced } = evaluateThresholdCrossing(
        p.announcedThresholds,
        remainingMs
      );
      return {
        ...base,
        phase: "running",
        announcedThresholds: nextAnnounced,
      };
    }

    case "MARK_COMPLETION_SOUND_PLAYED": {
      if (state.completionSoundPlayed) return state;
      return { ...state, completionSoundPlayed: true };
    }

    case "REPORT_CLOCK_DISCONTINUITY": {
      return { ...state, clockDiscontinuityWarning: action.message };
    }

    case "DISMISS_CLOCK_WARNING": {
      return { ...state, clockDiscontinuityWarning: null };
    }

    case "DISMISS_ANNOUNCEMENT": {
      return { ...state, activeAnnouncement: null };
    }

    default:
      return state;
  }
}

export function selectDerivedTimerView(
  state: TimerState,
  nowMs: number
): DerivedTimerView {
  let prestartRemainingMs = 0;
  let competitionRemainingMs = state.effectiveDurationMs;

  if (state.phase === "idle") {
    prestartRemainingMs = state.prestartDurationMs;
    competitionRemainingMs = state.configuredDurationMs;
  } else if (state.phase === "prestart") {
    prestartRemainingMs = clampNonNegative((state.startAtMs ?? nowMs) - nowMs);
    competitionRemainingMs = state.effectiveDurationMs;
  } else if (state.phase === "running") {
    prestartRemainingMs = 0;
    competitionRemainingMs = clampNonNegative((state.endAtMs ?? nowMs) - nowMs);
  } else if (state.phase === "paused") {
    if (state.pausedFrom === "prestart") {
      prestartRemainingMs = clampNonNegative(state.pausedRemainingMs ?? 0);
      competitionRemainingMs = state.effectiveDurationMs;
    } else {
      prestartRemainingMs = 0;
      competitionRemainingMs = clampNonNegative(state.pausedRemainingMs ?? 0);
    }
  } else if (state.phase === "finished") {
    prestartRemainingMs = 0;
    competitionRemainingMs = 0;
  }

  const displayRemainingMs =
    state.phase === "prestart" ||
    (state.phase === "paused" && state.pausedFrom === "prestart")
      ? prestartRemainingMs
      : competitionRemainingMs;

  const warningLevel = getWarningLevel(competitionRemainingMs, state.phase);
  const isFinalTenSeconds =
    state.phase === "running" &&
    competitionRemainingMs > 0 &&
    warningLevel === "final10";

  const isGoOverlayVisible =
    state.phase === "running" &&
    state.goOverlayUntilMs !== null &&
    nowMs < state.goOverlayUntilMs;

  const progressPercent =
    state.phase === "idle" || state.phase === "prestart"
      ? 100
      : state.phase === "finished"
        ? 0
        : calculateProgressPercent(
            competitionRemainingMs,
            state.effectiveDurationMs
          );

  const canAdjustTime =
    state.phase === "running" ||
    (state.phase === "paused" && state.pausedFrom === "running");

  const statusLabel = getWarningStatusText(
    warningLevel,
    state.phase,
    state.settings.customTitle,
    EVENT_CONFIG.defaultSessionTitle
  );

  return {
    phase: state.phase,
    prestartRemainingMs,
    prestartSeconds: msToDisplaySeconds(prestartRemainingMs),
    competitionRemainingMs,
    displayRemainingMs,
    formatted: formatHMS(competitionRemainingMs),
    warningLevel,
    isFinalTenSeconds,
    isGoOverlayVisible,
    progressPercent,
    effectiveDurationMs: state.effectiveDurationMs,
    canAdjustTime,
    statusLabel,
  };
}

export function toPersistedSessionRecord(
  state: TimerState,
  nowMs: number
): PersistedSessionRecord {
  return {
    schemaVersion: EVENT_CONFIG.storageSchemaVersion,
    sessionId: state.sessionId,
    phase: state.phase,
    pausedFrom: state.pausedFrom,
    configuredDurationMs: state.configuredDurationMs,
    effectiveDurationMs: state.effectiveDurationMs,
    prestartDurationMs: state.prestartDurationMs,
    startAtMs: state.startAtMs,
    endAtMs: state.endAtMs,
    pausedRemainingMs: state.pausedRemainingMs,
    announcedThresholds: state.announcedThresholds,
    completionSoundPlayed: state.completionSoundPlayed,
    settings: state.settings,
    savedAtMs: nowMs,
  };
}
