"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { EVENT_CONFIG } from "@/config/event";
import {
  clearPersistedSession,
  loadPersistedSession,
  savePersistedSession,
} from "@/lib/storage/sessionStorage";
import {
  browserClock,
  createInitialTimerState,
  selectDerivedTimerView,
  timerReducer,
  toPersistedSessionRecord,
} from "@/lib/timer/reducer";
import type {
  DerivedTimerView,
  TimerSettings,
  TimerState,
} from "@/lib/timer/types";
import { useAudio } from "./useAudio";
import { useSessionController } from "./useSession";
import { useWakeLock, type WakeLockStatus } from "./useWakeLock";

function generateSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `mlh-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export interface UseTimerReturn {
  hydrated: boolean;
  state: TimerState;
  view: DerivedTimerView;
  nowMs: number;
  storageNotice: string | null;
  dismissStorageNotice: () => void;
  audioSupported: boolean;
  audioBlocked: boolean;
  wakeLockStatus: WakeLockStatus;
  isSecondaryTab: boolean;
  takeOverControl: () => void;
  updateSettings: (patch: Partial<TimerSettings>) => void;
  startSession: (overrideSettings?: Partial<TimerSettings>, forceReplace?: boolean) => void;
  startDemo: (forceReplace?: boolean) => void;
  pause: () => void;
  resume: () => void;
  togglePauseResume: () => void;
  adjustTime: (deltaMs: number) => void;
  resetToIdle: () => void;
  toggleSound: () => void;
  setSoundVolume: (volume: number) => void;
  testSound: () => void;
  dismissClockWarning: () => void;
  dismissAnnouncement: () => void;
}

export function useTimer(): UseTimerReturn {
  const [state, dispatch] = useReducer(
    timerReducer,
    undefined,
    () => createInitialTimerState()
  );
  const [hydrated, setHydrated] = useState(false);
  const [nowMs, setNowMs] = useState<number>(0);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Refs for monotonic clock jump detection
  const lastSampleRef = useRef<{ wall: number; mono: number } | null>(null);

  // Refs to ensure audio cues fire once per second / phase without replaying missed ticks
  const lastPrestartBeepRef = useRef<number | null>(null);
  const lastFinalBeepRef = useRef<number | null>(null);
  const lastAnnouncementIdRef = useRef<number>(0);
  const prevPhaseRef = useRef<TimerState["phase"]>("idle");

  const hasActiveLiveSession =
    !state.isDemo &&
    (state.phase === "prestart" ||
      state.phase === "running" ||
      state.phase === "paused");

  const hydrateFromStorage = useCallback(() => {
    const result = loadPersistedSession();
    if (result.errorMessage) {
      setStorageNotice(result.errorMessage);
    }
    const currentNow = browserClock.now();
    setNowMs(currentNow);
    if (result.data) {
      dispatch({
        type: "HYDRATE_SESSION",
        persisted: result.data,
        nowMs: currentNow,
      });
    }
  }, []);

  const { isSecondaryTab, takeOverControl, notifyStateUpdated } =
    useSessionController(hasActiveLiveSession, hydrateFromStorage);

  // Secondary tab is always muted so two tabs never emit duplicate audio
  const effectiveAudioEnabled = state.settings.soundEnabled && !isSecondaryTab;
  const audio = useAudio(effectiveAudioEnabled, state.settings.soundVolume);

  const shouldKeepAwake =
    hydrated &&
    !isSecondaryTab &&
    (state.phase === "prestart" || state.phase === "running");
  const wakeLockStatus = useWakeLock(shouldKeepAwake);

  // Hydrate persisted state once on client mount (scheduled via microtask to avoid sync setState in effect)
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      hydrateFromStorage();
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, [hydrateFromStorage]);

  // Persist meaningful transitions (never on every tick, never overwriting live session with demo)
  const persistSignature = useMemo(
    () =>
      JSON.stringify({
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
      }),
    [state]
  );

  useEffect(() => {
    if (!hydrated || state.isDemo || isSecondaryTab) return;
    const record = toPersistedSessionRecord(stateRef.current, browserClock.now());
    const res = savePersistedSession(record);
    if (!res.ok && res.errorMessage) {
      setStorageNotice(res.errorMessage);
    } else {
      notifyStateUpdated();
    }
  }, [hydrated, state.isDemo, isSecondaryTab, persistSignature, notifyStateUpdated]);

  // Single authoritative tick scheduler + visibility/focus immediate recalculation
  useEffect(() => {
    if (!hydrated) return;

    const isActive = state.phase === "prestart" || state.phase === "running";
    if (!isActive) {
      lastSampleRef.current = null;
      return;
    }

    const sampleNow = () => {
      const wall = browserClock.now();
      const mono = browserClock.monotonicNow();

      // Detect sudden manual system clock jumps while tab is actively visible
      if (
        lastSampleRef.current !== null &&
        typeof document !== "undefined" &&
        document.visibilityState === "visible"
      ) {
        const wallDelta = wall - lastSampleRef.current.wall;
        const monoDelta = mono - lastSampleRef.current.mono;
        const discrepancy = Math.abs(wallDelta - monoDelta);
        if (
          discrepancy > EVENT_CONFIG.clockDiscontinuityThresholdMs &&
          monoDelta < EVENT_CONFIG.clockDiscontinuityThresholdMs
        ) {
          dispatch({
            type: "REPORT_CLOCK_DISCONTINUITY",
            message:
              "System clock jump detected. Verify the remaining time and adjust if needed.",
          });
        }
      }

      lastSampleRef.current = { wall, mono };
      setNowMs(wall);
      dispatch({ type: "TICK", nowMs: wall });
    };

    sampleNow();
    const intervalId = window.setInterval(sampleNow, EVENT_CONFIG.tickIntervalMs);

    const handleVisibilityOrFocus = () => {
      // Reset monotonic reference on visibility return so sleep isn't misflagged as a manual jump
      lastSampleRef.current = {
        wall: browserClock.now(),
        mono: browserClock.monotonicNow(),
      };
      // Reset beep tracking so we don't replay stale ticks after tab suspension
      lastPrestartBeepRef.current = null;
      lastFinalBeepRef.current = null;
      sampleNow();
    };

    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
    };
  }, [hydrated, state.phase]);

  const view = useMemo(
    () => selectDerivedTimerView(state, nowMs || browserClock.now()),
    [state, nowMs]
  );

  // Audio cue synchronization — driven purely by derived state transitions
  useEffect(() => {
    if (!hydrated) return;

    const prevPhase = prevPhaseRef.current;
    prevPhaseRef.current = state.phase;

    // Cancel stale audio on pause or reset
    if (state.phase === "paused" || state.phase === "idle") {
      audio.cancelAll();
      lastPrestartBeepRef.current = null;
      lastFinalBeepRef.current = null;
      return;
    }

    // Play GO chime once when transitioning prestart -> running (or starting with 0s prestart)
    if (
      state.phase === "running" &&
      prevPhase !== "running" &&
      prevPhase !== "paused" &&
      view.isGoOverlayVisible
    ) {
      audio.playGo();
    }

    // Pre-start per-second tick (only while tab is visible to avoid delayed/missed bursts)
    if (
      state.phase === "prestart" &&
      typeof document !== "undefined" &&
      document.visibilityState === "visible"
    ) {
      const sec = view.prestartSeconds;
      if (sec > 0 && lastPrestartBeepRef.current !== sec) {
        lastPrestartBeepRef.current = sec;
        audio.playPrestartTick(sec);
      }
    } else {
      lastPrestartBeepRef.current = null;
    }

    // Final 10 seconds per-second tick
    if (
      view.isFinalTenSeconds &&
      typeof document !== "undefined" &&
      document.visibilityState === "visible"
    ) {
      const sec = view.formatted.totalSeconds;
      if (sec > 0 && sec <= 10 && lastFinalBeepRef.current !== sec) {
        lastFinalBeepRef.current = sec;
        audio.playFinalTick(sec);
      }
    } else {
      lastFinalBeepRef.current = null;
    }

    // Warning announcement chime (once per announcement ID)
    if (
      state.activeAnnouncement &&
      state.activeAnnouncement.id !== lastAnnouncementIdRef.current
    ) {
      lastAnnouncementIdRef.current = state.activeAnnouncement.id;
      audio.playWarning(state.activeAnnouncement.level);
    }

    // Completion chime (at most once per live session; never when restoring finished state)
    if (state.phase === "finished" && !state.completionSoundPlayed) {
      audio.playCompletion();
      dispatch({ type: "MARK_COMPLETION_SOUND_PLAYED" });
    }
  }, [
    hydrated,
    state.phase,
    state.activeAnnouncement,
    state.completionSoundPlayed,
    view.prestartSeconds,
    view.isFinalTenSeconds,
    view.isGoOverlayVisible,
    view.formatted.totalSeconds,
    audio,
  ]);

  const updateSettings = useCallback((patch: Partial<TimerSettings>) => {
    dispatch({ type: "UPDATE_SETTINGS", patch });
  }, []);

  const startSession = useCallback(
    (overrideSettings?: Partial<TimerSettings>, forceReplace = false) => {
      void audio.unlock();
      const now = browserClock.now();
      setNowMs(now);
      lastPrestartBeepRef.current = null;
      lastFinalBeepRef.current = null;
      dispatch({
        type: "START_SESSION",
        nowMs: now,
        sessionId: generateSessionId(),
        overrideSettings,
        forceReplace,
      });
    },
    [audio]
  );

  const startDemo = useCallback(
    (forceReplace = false) => {
      void audio.unlock();
      const now = browserClock.now();
      setNowMs(now);
      lastPrestartBeepRef.current = null;
      lastFinalBeepRef.current = null;
      dispatch({
        type: "START_DEMO",
        nowMs: now,
        sessionId: generateSessionId(),
        forceReplace,
      });
    },
    [audio]
  );

  const pause = useCallback(() => {
    const now = browserClock.now();
    setNowMs(now);
    audio.cancelAll();
    dispatch({ type: "PAUSE", nowMs: now });
  }, [audio]);

  const resume = useCallback(() => {
    void audio.unlock();
    const now = browserClock.now();
    setNowMs(now);
    lastPrestartBeepRef.current = null;
    lastFinalBeepRef.current = null;
    dispatch({ type: "RESUME", nowMs: now });
  }, [audio]);

  const togglePauseResume = useCallback(() => {
    if (stateRef.current.phase === "paused") {
      resume();
    } else if (
      stateRef.current.phase === "running" ||
      stateRef.current.phase === "prestart"
    ) {
      pause();
    }
  }, [pause, resume]);

  const adjustTime = useCallback((deltaMs: number) => {
    const now = browserClock.now();
    setNowMs(now);
    dispatch({ type: "ADJUST_TIME", deltaMs, nowMs: now });
  }, []);

  const resetToIdle = useCallback(() => {
    audio.cancelAll();
    lastPrestartBeepRef.current = null;
    lastFinalBeepRef.current = null;
    const wasDemo = stateRef.current.isDemo;
    dispatch({ type: "RESET_TO_IDLE" });
    // If resetting a real session (not demo), update storage immediately
    if (!wasDemo) {
      clearPersistedSession();
    }
  }, [audio]);

  const toggleSound = useCallback(() => {
    const next = !stateRef.current.settings.soundEnabled;
    if (next) {
      void audio.unlock();
    } else {
      audio.cancelAll();
    }
    dispatch({ type: "UPDATE_SETTINGS", patch: { soundEnabled: next } });
  }, [audio]);

  const setSoundVolume = useCallback(
    (volume: number) => {
      const clamped = Math.max(0, Math.min(1, volume));
      if (clamped > 0 && !stateRef.current.settings.soundEnabled) {
        void audio.unlock();
        dispatch({
          type: "UPDATE_SETTINGS",
          patch: { soundVolume: clamped, soundEnabled: true },
        });
      } else {
        dispatch({ type: "UPDATE_SETTINGS", patch: { soundVolume: clamped } });
      }
    },
    [audio]
  );

  const testSound = useCallback(() => {
    audio.playTestTone();
  }, [audio]);

  const dismissStorageNotice = useCallback(() => setStorageNotice(null), []);
  const dismissClockWarning = useCallback(
    () => dispatch({ type: "DISMISS_CLOCK_WARNING" }),
    []
  );
  const dismissAnnouncement = useCallback(
    () => dispatch({ type: "DISMISS_ANNOUNCEMENT" }),
    []
  );

  return {
    hydrated,
    state,
    view,
    nowMs,
    storageNotice,
    dismissStorageNotice,
    audioSupported: audio.audioSupported,
    audioBlocked: audio.audioBlocked,
    wakeLockStatus,
    isSecondaryTab,
    takeOverControl,
    updateSettings,
    startSession,
    startDemo,
    pause,
    resume,
    togglePauseResume,
    adjustTime,
    resetToIdle,
    toggleSound,
    setSoundVolume,
    testSound,
    dismissClockWarning,
    dismissAnnouncement,
  };
}
