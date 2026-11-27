"use client";

import { Pause } from "lucide-react";
import { EventHeader } from "@/components/branding/EventHeader";
import { EventSlogan } from "@/components/branding/EventSlogan";
import { GiantCountdownDisplay } from "@/components/timer/GiantCountdownDisplay";
import type { DerivedTimerView } from "@/lib/timer/types";

interface LaunchScreenProps {
  view: DerivedTimerView;
  prestartDurationMs: number;
  isDemo: boolean;
  reducedMotion: boolean;
}

export function LaunchScreen({
  view,
  prestartDurationMs,
  isDemo,
  reducedMotion,
}: LaunchScreenProps) {
  const currentSec = view.prestartSeconds;
  const isPaused = view.phase === "paused";
  const isRed = currentSec <= 1;
  const isYellow = currentSec === 2 || currentSec === 3;

  const digitColor = isRed
    ? "var(--red)"
    : isYellow
      ? "var(--yellow)"
      : "var(--white)";

  const ringColor = isRed ? "#FF1035" : isYellow ? "#FFDF00" : "#00C9EF";

  const totalPrestart = Math.max(1000, prestartDurationMs);
  const ringProgress = Math.max(
    0,
    Math.min(1, view.prestartRemainingMs / totalPrestart)
  );

  const statusPill = (
    <div
      className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-1 text-xs font-extrabold tracking-[0.22em] uppercase sm:text-sm ${
        isPaused
          ? "border-[#FFDF00] bg-[#FFDF00]/15 text-[#FFDF00]"
          : isRed
            ? "border-[#FF1035] bg-[#FF1035]/15 text-[#FF5E77]"
            : isYellow
              ? "border-[#FFDF00] bg-[#FFDF00]/12 text-[#FFDF00]"
              : "border-[#00C9EF]/60 bg-[#06164A] text-[#00C9EF]"
      }`}
    >
      {isPaused ? (
        <>
          <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          <span>LAUNCH PAUSED</span>
        </>
      ) : (
        <>
          <span
            className="status-dot-live h-2 w-2 rounded-full"
            style={{ backgroundColor: ringColor, color: ringColor }}
            aria-hidden="true"
          />
          <span>GET READY</span>
        </>
      )}
    </div>
  );

  return (
    <div className="flex flex-1 flex-col items-center justify-between py-0.5">
      <header className="w-full">
        <EventHeader
          layout="broadcast-bar"
          isDemo={isDemo}
          headingLevel="h1"
          rightSlot={statusPill}
        />
      </header>

      <GiantCountdownDisplay
        second={currentSec}
        progress={ringProgress}
        digitColor={digitColor}
        ringColor={ringColor}
        isUrgent={currentSec <= 3}
        isPaused={isPaused}
        reducedMotion={reducedMotion}
      />

      <footer className="mx-auto flex w-full max-w-[min(96vw,116rem)] flex-wrap items-center justify-between gap-2 border-t border-[#8498B8]/20 pt-2.5 pb-14 sm:pb-16">
        <p className="font-tech-mono m-0 text-xs font-bold tracking-[0.16em] uppercase text-[#8498B8] sm:text-sm">
          Competition Clock Armed:{" "}
          <span className="text-white">{view.formatted.formatted}</span>
        </p>
        <EventSlogan size="sm" />
      </footer>
    </div>
  );
}
