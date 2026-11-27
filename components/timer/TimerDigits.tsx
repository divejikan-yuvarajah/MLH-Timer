import type { FormattedHMS, TimerPhase, WarningLevel } from "@/lib/timer/types";

interface TimerDigitsProps {
  formatted: FormattedHMS;
  phase: TimerPhase;
  warningLevel: WarningLevel;
}

export function TimerDigits({
  formatted,
  phase,
  warningLevel,
}: TimerDigitsProps) {
  const isPaused = phase === "paused";
  const isCritical = warningLevel === "critical60" || warningLevel === "final10";
  const isWarn5 = warningLevel === "warn5";
  const isWarn10 = warningLevel === "warn10";
  const isWarn30 = warningLevel === "warn30";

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

  // Solid poster-token state indicator for top bar and colon beacons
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
    { value: formatted.hours, label: "HOURS" },
    { value: formatted.minutes, label: "MINUTES" },
    { value: formatted.seconds, label: "SECONDS" },
  ] as const;

  return (
    <div
      className="flex w-full items-center justify-center select-none"
      aria-label={`Time remaining: ${formatted.hours} hours, ${formatted.minutes} minutes, ${formatted.seconds} seconds`}
    >
      <div className="grid w-full max-w-[min(96vw,116rem)] grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-x-[clamp(0.35rem,1.1vw,1.4rem)]">
        {groups.map((group, idx) => (
          <div key={group.label} className="contents">
            {/* Pure White Swiss Architectural Scoreboard Box */}
            <div
              className={`mlh-digit-chamber relative flex flex-col items-center justify-center overflow-hidden rounded-2xl px-[clamp(0.25rem,0.9vw,1.35rem)] pt-[clamp(0.55rem,1.8vh,1.6rem)] pb-[clamp(0.45rem,1.4vh,1.15rem)] transition-colors duration-300 sm:rounded-3xl ${
                isPaused ? "mlh-digit-chamber--paused" : ""
              }`}
            >
              {/* Solid 4px top state stripe */}
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[4px] transition-colors duration-300"
                style={{ backgroundColor: accentColor }}
              />

              {/* Subtle 1px mechanical split-flap midpoint rule */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-1/2 h-px bg-[#03091F]/[0.06]"
              />

              <span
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

            {/* Crisp solid colon separators (zero neon glow) */}
            {idx < 2 && (
              <div
                aria-hidden="true"
                className="flex flex-col items-center justify-center gap-[clamp(0.75rem,2.6vh,2.4rem)] pb-[clamp(0.85rem,1.8vh,1.6rem)]"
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
