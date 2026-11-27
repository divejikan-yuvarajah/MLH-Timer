"use client";

import { useEffect, useRef } from "react";
import { Pause } from "lucide-react";
import { EventHeader } from "@/components/branding/EventHeader";
import { EventSlogan } from "@/components/branding/EventSlogan";
import { animateCountdownDigit } from "@/components/motion/gsapHelpers";
import { CountdownRing } from "@/components/timer/CountdownRing";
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
  const digitRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);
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

  const digitShadow = isRed
    ? "0 0 64px rgba(255, 16, 53, 0.58)"
    : isYellow
      ? "0 0 54px rgba(255, 223, 0, 0.45)"
      : "0 0 42px rgba(0, 201, 239, 0.34)";

  const totalPrestart = Math.max(1000, prestartDurationMs);
  const ringProgress = Math.max(
    0,
    Math.min(1, view.prestartRemainingMs / totalPrestart)
  );

  // Synchronized with audio tick: fires on exact displayed second transition
  useEffect(() => {
    if (isPaused || currentSec <= 0) return;
    const anim = animateCountdownDigit(
      digitRef.current,
      reducedMotion,
      currentSec <= 3,
      haloRef.current
    );
    return () => {
      anim?.kill();
    };
  }, [currentSec, isPaused, reducedMotion]);

  const statusPill = (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-1 text-xs font-extrabold tracking-[0.26em] uppercase sm:text-sm ${
        isPaused
          ? "border-[#FFDF00]/80 bg-[#FFDF00]/16 text-[#FFDF00]"
          : isRed
            ? "border-[#FF1035]/80 bg-[#FF1035]/16 text-[#FF4D6A]"
            : isYellow
              ? "border-[#FFDF00]/70 bg-[#FFDF00]/14 text-[#FFDF00]"
              : "border-[#00C9EF]/50 bg-[#06164A]/85 text-[#00C9EF]"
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
      {/* Compact full-width broadcast bar leaves maximal vertical height for the giant numeral */}
      <header className="w-full">
        <EventHeader
          layout="broadcast-bar"
          isDemo={isDemo}
          headingLevel="h1"
          rightSlot={statusPill}
        />
      </header>

      {/* Center monumental numeral (~55-70% viewport height) framed by dynamic telemetry ring */}
      <div className="relative flex flex-1 items-center justify-center">
        {/* Controlled depth glow halo animated with each tick */}
        <div
          ref={haloRef}
          aria-hidden="true"
          className="pointer-events-none absolute h-[clamp(14rem,46dvh,32rem)] w-[clamp(14rem,46dvh,32rem)] rounded-full"
          style={{
            background: `radial-gradient(circle, ${ringColor}40 0%, ${ringColor}08 55%, transparent 74%)`,
            opacity: 0.35,
          }}
        />

        <CountdownRing progress={ringProgress} accentColor={ringColor} />

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <div
            ref={digitRef}
            className="font-timer countdown-giant-digit font-black select-none"
            style={{ color: digitColor, textShadow: digitShadow }}
          >
            {Math.max(1, currentSec)}
          </div>
        </div>
      </div>

      {/* Bottom bar: competition clock ready + slogan (clear of floating toolbar) */}
      <footer className="mx-auto flex w-full max-w-[min(94vw,104rem)] flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 pb-14 sm:pb-16">
        <p className="font-tech-mono m-0 text-xs font-bold tracking-[0.18em] uppercase text-[#95AACE] sm:text-sm">
          Competition Clock Armed:{" "}
          <span className="text-white">{view.formatted.formatted}</span>
        </p>
        <EventSlogan size="sm" />
      </footer>
    </div>
  );
}
