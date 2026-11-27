"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import { PosterBackground } from "@/components/background/PosterBackground";
import { ConfirmDialog } from "@/components/controls/ConfirmDialog";
import { HelpDialog } from "@/components/controls/HelpDialog";
import { OrganiserToolbar } from "@/components/controls/OrganiserToolbar";
import { SettingsDialog } from "@/components/controls/SettingsDialog";
import { FinishedScreen } from "@/components/screens/FinishedScreen";
import { LaunchScreen } from "@/components/screens/LaunchScreen";
import { RunningScreen } from "@/components/screens/RunningScreen";
import { SetupScreen } from "@/components/screens/SetupScreen";
import { GoOverlay } from "@/components/timer/GoOverlay";
import { useFullscreen } from "@/hooks/useFullscreen";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useTimer } from "@/hooks/useTimer";
import type { TimerSettings } from "@/lib/timer/types";

type ConfirmIntent =
  | { kind: "reset" }
  | { kind: "demo" }
  | { kind: "replace"; nextSettings: TimerSettings }
  | null;

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    tag === "OPTION"
  ) {
    return true;
  }
  if (target.isContentEditable) return true;
  return false;
}

function isActivatableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest("button, a, [role='button'], summary"));
}

export function TimerApp() {
  const timer = useTimer();
  const fullscreen = useFullscreen();
  const reducedMotion = useReducedMotion();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [confirmIntent, setConfirmIntent] = useState<ConfirmIntent>(null);

  const [toolbarVisible, setToolbarVisible] = useState(true);
  const [toolbarFocused, setToolbarFocused] = useState(false);
  const [setupRevision, setSetupRevision] = useState(0);
  const hideTimerRef = useRef<number | null>(null);

  const anyDialogOpen = settingsOpen || helpOpen || confirmIntent !== null;
  const isPresentationMode = timer.state.phase !== "idle";
  const shouldKeepToolbarVisible =
    !isPresentationMode ||
    anyDialogOpen ||
    toolbarFocused ||
    timer.state.phase === "paused" ||
    timer.state.phase === "finished";

  const effectiveToolbarVisible = shouldKeepToolbarVisible || toolbarVisible;

  const scheduleToolbarHide = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (shouldKeepToolbarVisible) return;
    hideTimerRef.current = window.setTimeout(() => {
      setToolbarVisible(false);
    }, EVENT_CONFIG.toolbarAutoHideMs);
  }, [shouldKeepToolbarVisible]);

  const revealToolbar = useCallback(() => {
    setToolbarVisible(true);
    scheduleToolbarHide();
  }, [scheduleToolbarHide]);

  // Auto-hide organiser controls during presentation inactivity
  useEffect(() => {
    if (shouldKeepToolbarVisible) {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      return;
    }

    scheduleToolbarHide();

    const handleActivity = () => {
      revealToolbar();
    };

    window.addEventListener("pointermove", handleActivity, { passive: true });
    window.addEventListener("pointerdown", handleActivity, { passive: true });
    window.addEventListener("touchstart", handleActivity, { passive: true });

    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      window.removeEventListener("pointermove", handleActivity);
      window.removeEventListener("pointerdown", handleActivity);
      window.removeEventListener("touchstart", handleActivity);
    };
  }, [shouldKeepToolbarVisible, scheduleToolbarHide, revealToolbar]);

  // Derive screen-reader live region text purely from meaningful transitions (never per-second)
  const ann = timer.state.activeAnnouncement;
  const assertiveAnnouncement = !timer.hydrated
    ? ""
    : timer.state.phase === "finished"
      ? "Time's up! Hacking has ended. Stop development and submit your project."
      : ann && (ann.level === "critical60" || ann.level === "warn5")
        ? `${ann.headline}. ${ann.detail}`
        : "";

  const politeAnnouncement = !timer.hydrated
    ? ""
    : ann && ann.level !== "critical60" && ann.level !== "warn5"
      ? `${ann.headline}. ${ann.detail}`
      : timer.state.phase === "prestart"
        ? "Launch countdown started. Get ready."
        : timer.state.phase === "running"
          ? "Competition timer running."
          : timer.state.phase === "paused"
            ? "Timer paused."
            : "";

  // Global keyboard shortcuts (Section 16)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (anyDialogOpen) return;
      if (isInteractiveTarget(event.target)) return;

      // Never intercept native Escape
      if (event.key === "Escape") return;

      const keyLower = event.key.toLowerCase();

      // Space: Pause / Resume active timer (avoid firing when a button/link has focus)
      if (event.code === "Space" || event.key === " ") {
        if (isActivatableElement(event.target)) return;
        if (
          !timer.isSecondaryTab &&
          (timer.state.phase === "prestart" ||
            timer.state.phase === "running" ||
            timer.state.phase === "paused")
        ) {
          event.preventDefault();
          revealToolbar();
          timer.togglePauseResume();
        }
        return;
      }

      if (keyLower === "f") {
        event.preventDefault();
        void fullscreen.toggleFullscreen();
        return;
      }

      if (keyLower === "m") {
        event.preventDefault();
        revealToolbar();
        timer.toggleSound();
        return;
      }

      if (keyLower === "r") {
        if (timer.state.phase !== "idle" && !timer.isSecondaryTab) {
          event.preventDefault();
          setConfirmIntent({ kind: "reset" });
        }
        return;
      }

      if (keyLower === "e") {
        if (!timer.isSecondaryTab) {
          event.preventDefault();
          setSettingsOpen(true);
        }
        return;
      }

      if (event.key === "?") {
        event.preventDefault();
        setHelpOpen(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [anyDialogOpen, timer, fullscreen, revealToolbar]);

  const handleStartFromSetup = (validatedSettings: TimerSettings) => {
    timer.startSession(validatedSettings, false);
    if (validatedSettings.preferFullscreen && fullscreen.isSupported) {
      void fullscreen.enterFullscreen();
    }
  };

  const handleRequestDemo = () => {
    const liveExists =
      !timer.state.isDemo &&
      (timer.state.phase === "prestart" ||
        timer.state.phase === "running" ||
        timer.state.phase === "paused");
    if (liveExists) {
      setConfirmIntent({ kind: "demo" });
    } else {
      timer.startDemo(false);
    }
  };

  const handleRequestReplaceSession = (nextSettings: TimerSettings) => {
    setSettingsOpen(false);
    if (timer.state.phase === "idle") {
      timer.updateSettings(nextSettings);
      setSetupRevision((r) => r + 1);
      return;
    }
    setConfirmIntent({ kind: "replace", nextSettings });
  };

  const handleConfirmAction = () => {
    if (!confirmIntent) return;
    const intent = confirmIntent;
    setConfirmIntent(null);

    if (intent.kind === "reset") {
      timer.resetToIdle();
    } else if (intent.kind === "demo") {
      timer.startDemo(true);
    } else if (intent.kind === "replace") {
      timer.startSession(intent.nextSettings, true);
    }
  };

  const isLaunchView =
    timer.state.phase === "prestart" ||
    (timer.state.phase === "paused" && timer.state.pausedFrom === "prestart");

  const isRunningView =
    timer.state.phase === "running" ||
    (timer.state.phase === "paused" && timer.state.pausedFrom === "running");

  const activeOperationalNotice =
    timer.state.clockDiscontinuityWarning ??
    timer.storageNotice ??
    fullscreen.notice ??
    (timer.audioBlocked && timer.state.settings.soundEnabled
      ? "Browser blocked autoplay audio. Click Unmute or interact with controls to enable sound."
      : null);

  return (
    <>
      <PosterBackground
        phase={timer.state.phase}
        warningLevel={timer.view.warningLevel}
        reducedMotion={reducedMotion}
      />

      {/* Centralized screen-reader live regions (not inside inert dialogs) */}
      <div className="sr-only-util" aria-live="polite" aria-atomic="true">
        {politeAnnouncement}
      </div>
      <div className="sr-only-util" aria-live="assertive" aria-atomic="true">
        {assertiveAnnouncement}
      </div>

      {/* Secondary tab safety banner (prevents conflicting edits and duplicate audio) */}
      {timer.isSecondaryTab && (
        <div
          role="status"
          className="fixed inset-x-4 top-3 z-50 mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FFDF00]/75 bg-[#051138]/95 px-4 py-2.5 text-xs text-white shadow-xl sm:text-sm"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#FFDF00]" aria-hidden="true" />
            <span>
              Another tab is actively controlling this timer. Audio &amp; edits are paused here.
            </span>
          </span>
          <button
            type="button"
            onClick={timer.takeOverControl}
            className="min-h-[36px] rounded-lg bg-[#FFDF00] px-3 py-1 text-xs font-bold tracking-wider uppercase text-[#03091F] hover:brightness-110"
          >
            Take Over Control
          </button>
        </div>
      )}

      {/* Non-blocking operational notice bar (storage / clock jump / fullscreen / audio) */}
      {activeOperationalNotice && !timer.isSecondaryTab && (
        <div
          role="status"
          className="fixed inset-x-4 top-3 z-40 mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-xl border border-[#00C9EF]/50 bg-[#051138]/95 px-4 py-2 text-xs text-[#D8E3F6] shadow-lg sm:text-sm"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#00C9EF]" aria-hidden="true" />
            <span>{activeOperationalNotice}</span>
          </span>
          <button
            type="button"
            aria-label="Dismiss notice"
            onClick={() => {
              timer.dismissClockWarning();
              timer.dismissStorageNotice();
              fullscreen.clearNotice();
            }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#8498B8] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main viewport stage */}
      <main
        className={`presentation-stage ${
          isPresentationMode ? "presentation-stage--locked" : ""
        }`}
      >
        {!timer.hydrated ? (
          <div className="flex flex-1 items-center justify-center">
            <p className="font-display text-sm tracking-[0.22em] uppercase text-[#8498B8]">
              Initializing MLH Hack Day 2026 Timer…
            </p>
          </div>
        ) : timer.state.phase === "idle" ? (
          <SetupScreen
            key={setupRevision}
            settings={timer.state.settings}
            reducedMotion={reducedMotion}
            fullscreenSupported={fullscreen.isSupported}
            onUpdateSettings={timer.updateSettings}
            onChangeVolume={timer.setSoundVolume}
            onTestSound={timer.testSound}
            onStart={handleStartFromSetup}
            onStartDemo={handleRequestDemo}
            onOpenHelp={() => setHelpOpen(true)}
          />
        ) : isLaunchView ? (
          <LaunchScreen
            view={timer.view}
            prestartDurationMs={timer.state.prestartDurationMs}
            isDemo={timer.state.isDemo}
            reducedMotion={reducedMotion}
          />
        ) : isRunningView ? (
          <RunningScreen
            view={timer.view}
            endAtMs={timer.state.endAtMs}
            isDemo={timer.state.isDemo}
            activeAnnouncement={timer.state.activeAnnouncement}
            reducedMotion={reducedMotion}
            onDismissAnnouncement={timer.dismissAnnouncement}
          />
        ) : (
          <FinishedScreen
            isDemo={timer.state.isDemo}
            submissionUrl={timer.state.settings.submissionUrl}
            reducedMotion={reducedMotion}
            onNewSession={() => setConfirmIntent({ kind: "reset" })}
          />
        )}
      </main>

      {/* Non-blocking GO! overlay revealed at exact competition start */}
      <GoOverlay
        visible={timer.view.isGoOverlayVisible}
        reducedMotion={reducedMotion}
      />

      {/* Discreet Organiser Control Toolbar during presentation states */}
      {timer.hydrated && isPresentationMode && (
        <OrganiserToolbar
          visible={effectiveToolbarVisible}
          phase={timer.state.phase}
          canAdjustTime={timer.view.canAdjustTime}
          soundEnabled={timer.state.settings.soundEnabled}
          soundVolume={timer.state.settings.soundVolume}
          isFullscreen={fullscreen.isFullscreen}
          fullscreenSupported={fullscreen.isSupported}
          isSecondaryTab={timer.isSecondaryTab}
          onReveal={revealToolbar}
          onTogglePauseResume={timer.togglePauseResume}
          onAdjustTime={timer.adjustTime}
          onRequestReset={() => setConfirmIntent({ kind: "reset" })}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleSound={timer.toggleSound}
          onChangeVolume={timer.setSoundVolume}
          onToggleFullscreen={() => void fullscreen.toggleFullscreen()}
          onOpenHelp={() => setHelpOpen(true)}
          onFocusChange={setToolbarFocused}
        />
      )}

      {/* Native <dialog> Modals */}
      <SettingsDialog
        open={settingsOpen}
        phase={timer.state.phase}
        settings={timer.state.settings}
        onClose={() => setSettingsOpen(false)}
        onSaveDisplaySettings={timer.updateSettings}
        onTestSound={timer.testSound}
        onRequestReplaceSession={handleRequestReplaceSession}
      />

      <HelpDialog
        open={helpOpen}
        wakeLockStatus={timer.wakeLockStatus}
        onClose={() => setHelpOpen(false)}
      />

      <ConfirmDialog
        open={confirmIntent !== null}
        title={
          confirmIntent?.kind === "reset"
            ? timer.state.phase === "finished"
              ? "Start New Session?"
              : "Reset Active Session?"
            : confirmIntent?.kind === "demo"
              ? "Start 30-Second Demo?"
              : "Replace Active Session?"
        }
        message={
          confirmIntent?.kind === "reset"
            ? timer.state.phase === "finished"
              ? "Return to the timer configuration screen to set up a new session."
              : "This will stop the current countdown and return to configuration. Your current remaining time will be cleared."
            : confirmIntent?.kind === "demo"
              ? "A live session is currently active. Starting a rehearsal demo will switch this screen to demo mode without overwriting your saved competition preferences."
              : "This will replace the currently active session and immediately begin a new countdown with the updated duration."
        }
        confirmLabel={
          confirmIntent?.kind === "reset"
            ? timer.state.phase === "finished"
              ? "Return to Setup"
              : "Reset Session"
            : confirmIntent?.kind === "demo"
              ? "Start Demo"
              : "Replace Session"
        }
        cancelLabel="Keep Current Session"
        tone={confirmIntent?.kind === "demo" ? "warning" : "danger"}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmIntent(null)}
      />
    </>
  );
}
