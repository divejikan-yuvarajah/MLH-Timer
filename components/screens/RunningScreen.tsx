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
  const finalHaloRef = useRef<HTMLDivElement>(null);
  const isFinal10 = view.isFinalTenSeconds;
  const finalSec = view.formatted.totalSeconds;

  useEffect(() => {
    if (!isFinal10 || finalSec <= 0) return;
    const anim = animateCountdownDigit(
      finalDigitRef.current,
      reducedMotion,
      finalSec <= 3,
      finalHaloRef.current
    );
    return () => {
      anim?.kill();
    };
  }, [isFinal10, finalSec, reducedMotion]);

  // SCREEN 05 — FINAL TEN SECONDS (derived from authoritative endAtMs)
  if (isFinal10) {
    const isRed = finalSec <= 3;
    const accentColor = isRed ? "#FF1035" : "#FFDF00";
    const ringProgress = Math.max(
      0,
      Math.min(1, view.competitionRemainingMs / 10_000)
    );

    const finalBadge = (
      <div className="inline-flex items-center gap-2 rounded-full border border-[#FF1035]/85 bg-[#FF1035]/18 px-4 py-1 text-xs font-extrabold tracking-[0.2em] uppercase text-[#FF4D6A] sm:text-sm">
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

        <div className="relative flex flex-1 items-center justify-center">
          <div
            ref={finalHaloRef}
            aria-hidden="true"
            className="pointer-events-none absolute h-[clamp(14rem,46dvh,32rem)] w-[clamp(14rem,46dvh,32rem)] rounded-full"
            style={{
              background: `radial-gradient(circle, ${accentColor}48 0%, ${accentColor}0A 56%, transparent 74%)`,
              opacity: 0.45,
            }}
          />

          <CountdownRing
            progress={ringProgress}
            accentColor={accentColor}
            secondaryColor="rgba(255, 16, 53, 0.24)"
          />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <div
              ref={finalDigitRef}
              className="font-timer countdown-giant-digit font-black select-none"
              style={{
                color: accentColor,
                textShadow: `0 0 60px ${accentColor}77`,
              }}
            >
              {Math.max(1, finalSec)}
            </div>
          </div>
        </div>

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
    ? "border-[#FFDF00]/80 bg-[#FFDF00]/18 text-[#FFDF00]"
    : isCritical || isWarn5
      ? "border-[#FF1035]/80 bg-[#FF1035]/16 text-[#FF5E77]"
      : isWarn10 || isWarn30
        ? "border-[#FFDF00]/70 bg-[#FFDF00]/14 text-[#FFDF00]"
        : "border-[#00C9EF]/50 bg-[#06164A]/85 text-[#00C9EF]";

  const statusDotColor = isPaused
    ? "#FFDF00"
    : isCritical || isWarn5
      ? "#FF1035"
      : isWarn10 || isWarn30
        ? "#FFDF00"
        : "#00C9EF";

  const statusBadge = (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-1 text-xs font-extrabold tracking-[0.2em] uppercase sm:text-sm ${statusPillClass}`}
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
      {/* Top: full-width broadcast bar maximizing vertical stage height */}
      <header className="relative flex w-full flex-col items-center gap-2">
        <EventHeader
          layout="broadcast-bar"
          isDemo={isDemo}
          headingLevel="h1"
          rightSlot={statusBadge}
        />

        {/* Non-obstructive warning announcement overlay */}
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

      {/* Center: massive 80-90% width HH:MM:SS broadcast stage */}
      <div className="flex w-full flex-1 flex-col items-center justify-center py-1">
        {isPaused && (
          <div className="font-display mb-3 rounded-lg border border-[#FFDF00]/80 bg-[#FFDF00]/18 px-6 py-1 text-sm font-black tracking-[0.32em] uppercase text-[#FFDF00] sm:text-base">
            PAUSED
          </div>
        )}

        <TimerDigits
          formatted={view.formatted}
          phase={view.phase}
          warningLevel={view.warningLevel}
        />
      </div>

      {/* Bottom: wide telemetry progress rail + official slogan (clear of floating toolbar) */}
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
