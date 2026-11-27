"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { animateDigitTick } from "@/components/motion/gsapHelpers";
import type { FormattedHMS, TimerPhase, WarningLevel } from "@/lib/timer/types";

gsap.registerPlugin(useGSAP);

interface TimerDigitsProps {
  formatted: FormattedHMS;
  phase: TimerPhase;
  warningLevel: WarningLevel;
  reducedMotion: boolean;
}

export function TimerDigits({
  formatted,
  phase,
  warningLevel,
  reducedMotion,
}: TimerDigitsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hoursRef = useRef<HTMLSpanElement>(null);
  const minutesRef = useRef<HTMLSpanElement>(null);
  const secondsRef = useRef<HTMLSpanElement>(null);

  const prevHoursRef = useRef(formatted.hours);
  const prevMinutesRef = useRef(formatted.minutes);
  const prevSecondsRef = useRef(formatted.seconds);

  const isPaused = phase === "paused";
  const isCritical = warningLevel === "critical60" || warningLevel === "final10";
  const isWarn5 = warningLevel === "warn5";
  const isWarn10 = warningLevel === "warn10";
  const isWarn30 = warningLevel === "warn30";

  // 1. Staggered Swiss scoreboard entrance when the competition clock mounts
  useGSAP(
    () => {
      if (reducedMotion) return;
      gsap.fromTo(
        ".digit-card-enter",
        { y: 20, scale: 0.96, opacity: 0 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.5,
          stagger: 0.08,
          ease: "expo.out",
          clearProps: "transform",
        }
      );
      gsap.fromTo(
        ".digit-colon-enter",
        { scale: 0.6, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.36,
          delay: 0.16,
          stagger: 0.06,
          ease: "power2.out",
        }
      );
    },
    { scope: containerRef, dependencies: [reducedMotion] }
  );

  // 2. Crisp top state-bar wipe whenever warning level escalates
  useGSAP(
    () => {
      if (reducedMotion) return;
      gsap.fromTo(
        ".digit-state-stripe",
        { scaleX: 0, transformOrigin: "left center" },
        { scaleX: 1, duration: 0.38, stagger: 0.05, ease: "power3.out" }
      );
    },
    { scope: containerRef, dependencies: [warningLevel, reducedMotion] }
  );

  // 3. Subtle mechanical micro-settle ONLY on the specific unit that changed
  useEffect(() => {
    if (isPaused) return;
    if (prevHoursRef.current !== formatted.hours) {
      prevHoursRef.current = formatted.hours;
      animateDigitTick(hoursRef.current, reducedMotion);
    }
    if (prevMinutesRef.current !== formatted.minutes) {
      prevMinutesRef.current = formatted.minutes;
      animateDigitTick(minutesRef.current, reducedMotion);
    }
    if (prevSecondsRef.current !== formatted.seconds) {
      prevSecondsRef.current = formatted.seconds;
      animateDigitTick(secondsRef.current, reducedMotion);
    }
  }, [formatted.hours, formatted.minutes, formatted.seconds, isPaused, reducedMotion]);

  // High-contrast ink palette engineered for pure WHITE (#FFFFFF) scoreboard cards
  const digitColor = isPaused
    ? "#334155"
    : isCritical
      ? "var(--red-ink)"
      : isWarn5
        ? "#991B1B"
        : isWarn10
          ? "var(--amber-ink)"
          : "var(--navy-950)";

  const accentColor = isPaused
    ? "#FFDF00"
    : isCritical || isWarn5
      ? "#FF1035"
      : isWarn10 || isWarn30
        ? "#FFDF00"
        : "#00C9EF";

  const labelColor = isPaused
    ? "#475569"
    : isCritical || isWarn5
      ? "#B91C1C"
      : isWarn10 || isWarn30
        ? "#854D0E"
        : "#334E7B";

  const groups = [
    { value: formatted.hours, label: "HOURS", ref: hoursRef },
    { value: formatted.minutes, label: "MINUTES", ref: minutesRef },
    { value: formatted.seconds, label: "SECONDS", ref: secondsRef },
  ] as const;

  return (
    <div
      ref={containerRef}
      className="flex w-full items-center justify-center select-none"
      aria-label={`Time remaining: ${formatted.hours} hours, ${formatted.minutes} minutes, ${formatted.seconds} seconds`}
    >
      <div className="grid w-full max-w-[min(96vw,116rem)] grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-x-[clamp(0.35rem,1.1vw,1.4rem)]">
        {groups.map((group, idx) => (
          <div key={group.label} className="contents">
            {/* Pure White Swiss Architectural Scoreboard Box */}
            <div
              className={`digit-card-enter mlh-digit-chamber relative flex flex-col items-center justify-center overflow-hidden rounded-2xl px-[clamp(0.25rem,0.9vw,1.35rem)] pt-[clamp(0.55rem,1.8vh,1.6rem)] pb-[clamp(0.45rem,1.4vh,1.15rem)] transition-colors duration-300 sm:rounded-3xl ${
                isPaused ? "mlh-digit-chamber--paused" : ""
              }`}
            >
              {/* Solid 4px top state stripe animated via GSAP on threshold change */}
              <span
                aria-hidden="true"
                className="digit-state-stripe absolute inset-x-0 top-0 h-[4px] transition-colors duration-300"
                style={{ backgroundColor: accentColor }}
              />

              {/* Subtle 1px mechanical split-flap midpoint rule */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-1/2 h-px bg-[#03091F]/[0.06]"
              />

              <span
                ref={group.ref}
                className="font-timer timer-digits-hero relative z-10 inline-block min-w-[2ch] text-center font-black transition-colors duration-300"
                style={{ color: digitColor }}
              >
                {group.value}
              </span>

              <span
                className="font-display relative z-10 mt-[clamp(0.35rem,1.1vh,0.9rem)] text-[clamp(0.7rem,1.15vw,1.1rem)] font-extrabold tracking-[0.3em] uppercase transition-colors duration-300"
                style={{ color: labelColor }}
              >
                {group.label}
              </span>
            </div>

            {/* Crisp solid colon separators */}
            {idx < 2 && (
              <div
                aria-hidden="true"
                className="digit-colon-enter flex flex-col items-center justify-center gap-[clamp(0.75rem,2.6vh,2.4rem)] pb-[clamp(0.85rem,1.8vh,1.6rem)]"
              >
                <span
                  className="block h-[clamp(0.55rem,1.35vw,1.35rem)] w-[clamp(0.55rem,1.35vw,1.35rem)] rounded-sm transition-colors duration-300"
                  style={{ backgroundColor: accentColor }}
                />
                <span
                  className="block h-[clamp(0.55rem,1.35vw,1.35rem)] w-[clamp(0.55rem,1.35vw,1.35rem)] rounded-sm transition-colors duration-300"
                  style={{ backgroundColor: accentColor }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
