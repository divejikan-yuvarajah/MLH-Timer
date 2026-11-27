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
  const currentSec = view.prestartSeconds;
  const isPaused = view.phase === "paused";

  const isRed = currentSec <= 1;
  const isYellow = currentSec === 2 || currentSec === 3;

  const digitColor = isRed
    ? "var(--red)"
    : isYellow
      ? "var(--yellow)"
      : "var(--white)";

  const ringColor = isRed
    ? "#FF1035"
    : isYellow
      ? "#FFDF00"
      : "#00C9EF";

  // Smooth ring progress within the prestart duration
  const totalPrestart = Math.max(1000, prestartDurationMs);
  const ringProgress = Math.max(0, Math.min(1, view.prestartRemainingMs / totalPrestart));

  useEffect(() => {
    if (isPaused || currentSec <= 0) return;
    const tween = animateCountdownDigit(
      digitRef.current,
      reducedMotion,
      currentSec <= 3
    );
    return () => {
      tween?.kill();
    };
  }, [currentSec, isPaused, reducedMotion]);

  return (
    <div className="flex flex-1 flex-col items-center justify-between py-1">
      {/* Top branding */}
      <header className="flex flex-col items-center gap-2">
        <EventHeader compact isDemo={isDemo} showInstitution={false} headingLevel="h1" />

        <div
          className={`inline-flex items-center gap-2.5 rounded-full border px-4 py-1 text-xs font-bold tracking-[0.26em] uppercase sm:text-sm ${
            isPaused
              ? "border-[#FFDF00]/70 bg-[#FFDF00]/15 text-[#FFDF00]"
              : "border-[#00C9EF]/45 bg-[#06164A]/80 text-[#00C9EF]"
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
                className="status-dot-live h-2 w-2 rounded-full bg-[#00C9EF] text-[#00C9EF]"
                aria-hidden="true"
              />
              <span>GET READY</span>
            </>
          )}
        </div>
      </header>

      {/* Center giant numeral framed by circular broadcast ring */}
      <div className="relative flex flex-col items-center justify-center">
        <CountdownRing progress={ringProgress} accentColor={ringColor} />

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <div
            ref={digitRef}
            className="font-timer countdown-giant-digit font-black select-none"
            style={{ color: digitColor }}
          >
            {Math.max(1, currentSec)}
          </div>
        </div>
      </div>

      {/* Bottom info: full configured competition duration stays untouched */}
      <footer className="flex flex-col items-center gap-2 pb-1 text-center">
        <p className="font-timer m-0 text-xs font-semibold tracking-[0.18em] uppercase text-[#8498B8] sm:text-sm">
          Competition Clock Ready:{" "}
          <span className="text-white">{view.formatted.formatted}</span>
        </p>
        <EventSlogan size="sm" />
      </footer>
    </div>
  );
}
