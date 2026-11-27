"use client";

import { useEffect, useRef } from "react";
import { animateCountdownBeat } from "@/components/motion/gsapHelpers";
import { CountdownRing } from "@/components/timer/CountdownRing";

interface GiantCountdownDisplayProps {
  second: number;
  progress: number;
  digitColor: string;
  ringColor: string;
  trackColor?: string;
  isUrgent: boolean;
  isPaused?: boolean;
  reducedMotion: boolean;
}

/**
 * Shared monumental 10..1 countdown display with synchronized GSAP digit slam,
 * concentric vector shockwave ring, and cardinal tick snap.
 */
export function GiantCountdownDisplay({
  second,
  progress,
  digitColor,
  ringColor,
  trackColor,
  isUrgent,
  isPaused = false,
  reducedMotion,
}: GiantCountdownDisplayProps) {
  const digitRef = useRef<HTMLDivElement>(null);
  const shockwaveRef = useRef<SVGCircleElement>(null);
  const ticksRef = useRef<SVGGElement>(null);

  useEffect(() => {
    if (isPaused || second <= 0) return;
    const anim = animateCountdownBeat(
      digitRef.current,
      shockwaveRef.current,
      ticksRef.current,
      reducedMotion,
      isUrgent
    );
    return () => {
      anim?.kill();
    };
  }, [second, isPaused, isUrgent, reducedMotion]);

  return (
    <div className="relative flex flex-1 items-center justify-center">
      <CountdownRing
        progress={progress}
        accentColor={ringColor}
        secondaryColor={trackColor}
        shockwaveRef={shockwaveRef}
        ticksRef={ticksRef}
      />

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div
          ref={digitRef}
          className="font-timer countdown-giant-digit font-black select-none"
          style={{ color: digitColor }}
        >
          {Math.max(1, second)}
        </div>
      </div>
    </div>
  );
}
