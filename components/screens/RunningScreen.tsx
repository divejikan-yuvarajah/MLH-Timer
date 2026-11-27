"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, Pause } from "lucide-react";
import { EventHeader } from "@/components/branding/EventHeader";
import { EventSlogan } from "@/components/branding/EventSlogan";
import { animateCountdownDigit } from "@/components/motion/gsapHelpers";
import { CountdownRing } from "@/components/timer/CountdownRing";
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
  const finalDigitRef = useRef<HTMLDivElement>(null);
  const isFinal10 = view.isFinalTenSeconds;
  const finalSec = view.formatted.totalSeconds;

  // Animate each second in Screen 05 (Final 10 Seconds)
  useEffect(() => {
    if (!isFinal10 || finalSec <= 0) return;
    const tween = animateCountdownDigit(
      finalDigitRef.current,
      reducedMotion,
      finalSec <= 3
    );
    return () => {
      tween?.kill();
    };
  }, [isFinal10, finalSec, reducedMotion]);

  // SCREEN 05 — FINAL TEN SECONDS (derived directly from real competition deadline)
  if (isFinal10) {
    const isRed = finalSec <= 3;
    const accentColor = isRed ? "#FF1035" : "#FFDF00";
    const ringProgress = Math.max(
      0,
      Math.min(1, view.competitionRemainingMs / 10_000)
    );

    return (
      <div className="flex flex-1 flex-col items-center justify-between py-1">
        <header className="flex flex-col items-center gap-2 text-center">
          <EventHeader compact isDemo={isDemo} showInstitution={false} headingLevel="h1" />
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FF1035]/80 bg-[#FF1035]/15 px-5 py-1.5 text-xs font-extrabold tracking-[0.22em] uppercase text-[#FF1035] sm:text-sm">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <span>FINAL COUNTDOWN — SUBMIT YOUR PROJECTS</span>
          </div>
        </header>

        <div className="relative flex flex-col items-center justify-center">
          <CountdownRing
            progress={ringProgress}
            accentColor={accentColor}
            secondaryColor="rgba(255, 16, 53, 0.22)"
          />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <div
              ref={finalDigitRef}
              className="font-timer countdown-giant-digit font-black select-none"
              style={{ color: accentColor }}
            >
              {Math.max(1, finalSec)}
            </div>
          </div>
        </div>

        <footer className="flex w-full flex-col items-center gap-3 pb-1">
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
    ? "border-[#FFDF00]/75 bg-[#FFDF00]/16 text-[#FFDF00]"
    : isCritical || isWarn5
      ? "border-[#FF1035]/75 bg-[#FF1035]/14 text-[#FF5E77]"
      : isWarn10 || isWarn30
        ? "border-[#FFDF00]/65 bg-[#FFDF00]/12 text-[#FFDF00]"
        : "border-[#00C9EF]/45 bg-[#06164A]/80 text-[#00C9EF]";

  const statusDotColor = isPaused
    ? "#FFDF00"
    : isCritical || isWarn5
      ? "#FF1035"
      : isWarn10 || isWarn30
        ? "#FFDF00"
        : "#00C9EF";

  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-2 py-1">
      {/* Top: compact branding + status indicator + non-obstructive warning banner */}
      <header className="relative flex w-full flex-col items-center gap-2.5">
        <EventHeader compact isDemo={isDemo} showInstitution={false} headingLevel="h1" />

        <div
          className={`inline-flex items-center gap-2.5 rounded-full border px-4 py-1 text-xs font-bold tracking-[0.22em] uppercase sm:text-sm ${statusPillClass}`}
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

        {/* Non-obstructive threshold announcement floating cleanly below status pill */}
        {activeAnnouncement && !isPaused && (
          <div className="w-full px-2 pt-1">
            <WarningBanner
              announcement={activeAnnouncement}
              reducedMotion={reducedMotion}
              onDismiss={onDismissAnnouncement}
            />
          </div>
        )}
      </header>

      {/* Center: massive projector-dominant HH:MM:SS display */}
      <div className="flex w-full flex-1 flex-col items-center justify-center py-2">
        {isPaused && (
          <div className="font-display mb-3 rounded-md border border-[#FFDF00]/75 bg-[#FFDF00]/15 px-5 py-1 text-sm font-extrabold tracking-[0.3em] uppercase text-[#FFDF00] sm:text-base">
            PAUSED
          </div>
        )}

        <TimerDigits
          formatted={view.formatted}
          phase={view.phase}
          warningLevel={view.warningLevel}
        />
      </div>

      {/* Bottom: progress bar + slogan */}
      <footer className="flex w-full flex-col items-center gap-3 pb-1">
        <ProgressBar
          progressPercent={view.progressPercent}
          warningLevel={view.warningLevel}
          phase={view.phase}
          endAtMs={endAtMs}
        />
        <EventSlogan size="md" />
      </footer>
    </div>
  );
}
