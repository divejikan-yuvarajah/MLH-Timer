"use client";

import { AlertTriangle, Pause } from "lucide-react";
import { EventHeader } from "@/components/branding/EventHeader";
import { EventSlogan } from "@/components/branding/EventSlogan";
import { GiantCountdownDisplay } from "@/components/timer/GiantCountdownDisplay";
import { ProgressBar } from "@/components/timer/ProgressBar";
import { TimerDigits } from "@/components/timer/TimerDigits";
import { WarningBanner } from "@/components/timer/WarningBanner";
import type { ActiveAnnouncement, DerivedTimerView } from "@/lib/timer/types";

interface RunningScreenProps {
  view: DerivedTimerView;
  endAtMs: number | null;
  isDemo: boolean;
  activeAnnouncement: ActiveAnnouncement | null;
  reducedMotion: boolean;
  onDismissAnnouncement: () => void;
}

export function RunningScreen({
  view,
  endAtMs,
  isDemo,
  activeAnnouncement,
  reducedMotion,
  onDismissAnnouncement,
}: RunningScreenProps) {
  // SCREEN 05 — FINAL TEN SECONDS (derived from authoritative endAtMs)
  if (view.isFinalTenSeconds) {
    const finalSec = view.formatted.totalSeconds;
    const isRed = finalSec <= 3;
    const accentColor = isRed ? "#FF1035" : "#FFDF00";
    const ringProgress = Math.max(
      0,
      Math.min(1, view.competitionRemainingMs / 10_000)
    );

    const finalBadge = (
      <div className="inline-flex items-center gap-2 rounded-md border border-[#FF1035] bg-[#FF1035]/15 px-3.5 py-1 text-xs font-extrabold tracking-[0.2em] uppercase text-[#FF5E77] sm:text-sm">
        <AlertTriangle className="h-4 w-4 text-[#FF1035]" aria-hidden="true" />
        <span>FINAL COUNTDOWN — SUBMIT YOUR PROJECTS</span>
      </div>
    );

    return (
      <div className="flex flex-1 flex-col items-center justify-between py-0.5">
        <header className="w-full">
          <EventHeader
            layout="broadcast-bar"
            isDemo={isDemo}
            headingLevel="h1"
            rightSlot={finalBadge}
          />
        </header>

        <GiantCountdownDisplay
          second={finalSec}
          progress={ringProgress}
          digitColor={accentColor}
          ringColor={accentColor}
          trackColor="rgba(255, 16, 53, 0.24)"
          isUrgent={isRed}
          reducedMotion={reducedMotion}
        />

        <footer className="flex w-full flex-col items-center gap-2 pb-14 sm:pb-16">
          <ProgressBar
            progressPercent={view.progressPercent}
            warningLevel={view.warningLevel}
            phase={view.phase}
            endAtMs={endAtMs}
          />
          <EventSlogan size="sm" />
        </footer>
      </div>
    );
  }

  // SCREEN 03 — MAIN COMPETITION TIMER (Running / Paused)
  const isPaused = view.phase === "paused";
  const isCritical = view.warningLevel === "critical60";
  const isWarn5 = view.warningLevel === "warn5";
  const isWarn10 = view.warningLevel === "warn10";
  const isWarn30 = view.warningLevel === "warn30";

  const statusPillClass = isPaused
    ? "border-[#FFDF00] bg-[#FFDF00]/15 text-[#FFDF00]"
    : isCritical || isWarn5
      ? "border-[#FF1035] bg-[#FF1035]/15 text-[#FF5E77]"
      : isWarn10 || isWarn30
        ? "border-[#FFDF00] bg-[#FFDF00]/12 text-[#FFDF00]"
        : "border-[#00C9EF]/55 bg-[#06164A] text-[#00C9EF]";

  const statusDotColor = isPaused
    ? "#FFDF00"
    : isCritical || isWarn5
      ? "#FF1035"
      : isWarn10 || isWarn30
        ? "#FFDF00"
        : "#00C9EF";

  const statusBadge = (
    <div
      className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-1 text-xs font-extrabold tracking-[0.18em] uppercase sm:text-sm ${statusPillClass}`}
    >
      {isPaused ? (
        <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
      ) : (
        <span
          className="status-dot-live h-2 w-2 rounded-full"
          style={{ backgroundColor: statusDotColor, color: statusDotColor }}
          aria-hidden="true"
        />
      )}
      <span>{view.statusLabel}</span>
    </div>
  );

  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-2 py-0.5">
      <header className="relative flex w-full flex-col items-center gap-2">
        <EventHeader
          layout="broadcast-bar"
          isDemo={isDemo}
          headingLevel="h1"
          rightSlot={statusBadge}
        />

        {activeAnnouncement && !isPaused && (
          <div className="w-full px-2">
            <WarningBanner
              announcement={activeAnnouncement}
              reducedMotion={reducedMotion}
              onDismiss={onDismissAnnouncement}
            />
          </div>
        )}
      </header>

      <div className="flex w-full flex-1 flex-col items-center justify-center py-1">
        {isPaused && (
          <div className="font-display mb-3 rounded-md border border-[#FFDF00] bg-[#FFDF00]/15 px-5 py-1 text-sm font-black tracking-[0.3em] uppercase text-[#FFDF00] sm:text-base">
            PAUSED
          </div>
        )}

        <TimerDigits
          formatted={view.formatted}
          phase={view.phase}
          warningLevel={view.warningLevel}
          reducedMotion={reducedMotion}
        />
      </div>

      <footer className="flex w-full flex-col items-center gap-2.5 pb-14 sm:pb-16">
        <ProgressBar
          progressPercent={view.progressPercent}
          warningLevel={view.warningLevel}
          phase={view.phase}
          endAtMs={endAtMs}
        />
        <EventSlogan size="sm" />
      </footer>
    </div>
  );
}
