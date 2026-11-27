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

  // High-contrast ink palette engineered specifically for crisp WHITE scoreboard boxes (12:1+ contrast)
  const digitColor = isPaused
    ? "#334155"
    : isCritical
      ? "var(--crimson-on-white)"
      : isWarn5
        ? "#991B1B"
        : isWarn10
          ? "var(--amber-on-white)"
          : "var(--ink-on-white)";

  // Precision accent bar & colon beacon color
  const accentColor = isPaused
    ? "#F59E0B"
    : isCritical || isWarn5
      ? "#F41F45"
      : isWarn10 || isWarn30
        ? "#F59E0B"
        : "#0099FF";

  const accentGradient = isPaused
    ? "linear-gradient(90deg, #F59E0B 0%, #FBBF24 100%)"
    : isCritical || isWarn5
      ? "linear-gradient(90deg, #E11D48 0%, #FF2A54 100%)"
      : isWarn10 || isWarn30
        ? "linear-gradient(90deg, #D97706 0%, #FBBF24 100%)"
        : "linear-gradient(90deg, #2563EB 0%, #00D4FF 100%)";

  const borderColor = isPaused
    ? "rgba(245, 158, 11, 0.55)"
    : isCritical || isWarn5
      ? "rgba(244, 31, 69, 0.55)"
      : isWarn10 || isWarn30
        ? "rgba(245, 158, 11, 0.5)"
        : "rgba(255, 255, 255, 0.92)";

  const labelColor = isPaused
    ? "#475569"
    : isCritical || isWarn5
      ? "#BE123C"
      : isWarn10 || isWarn30
        ? "#92400E"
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
      <div className="grid w-full max-w-[min(94vw,106rem)] grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-x-[clamp(0.5rem,1.5vw,1.85rem)]">
        {groups.map((group, idx) => (
          <div key={group.label} className="contents">
            {/* Signature Crisp White Architectural Scoreboard Box */}
            <div
              className={`mlh-digit-chamber relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border-2 px-[clamp(0.4rem,1.5vw,2rem)] pt-[clamp(0.85rem,2.6vh,2.2rem)] pb-[clamp(0.65rem,1.9vh,1.6rem)] transition-colors duration-400 sm:rounded-3xl ${
                isPaused ? "mlh-digit-chamber--paused" : ""
              }`}
              style={{ borderColor }}
            >
              {/* Full-width top precision broadcast stripe */}
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[5px] transition-all duration-400"
                style={{ background: accentGradient }}
              />

              {/* Subtle architectural center hairline divider behind digits */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-1/2 h-px bg-slate-900/[0.05]"
              />

              <span
                className="font-timer timer-digits-hero relative z-10 inline-block min-w-[2ch] text-center font-black transition-colors duration-300"
                style={{ color: digitColor }}
              >
                {group.value}
              </span>

              <span
                className="font-display relative z-10 mt-[clamp(0.4rem,1.2vh,1rem)] text-[clamp(0.7rem,1.25vw,1.15rem)] font-extrabold tracking-[0.32em] uppercase transition-colors duration-300"
                style={{ color: labelColor }}
              >
                {group.label}
              </span>
            </div>

            {/* Precision luminous colon beacons */}
            {idx < 2 && (
              <div
                aria-hidden="true"
                className="flex flex-col items-center justify-center gap-[clamp(0.75rem,2.6vh,2.5rem)] pb-[clamp(0.9rem,2vh,1.8rem)]"
              >
                <span
                  className="block h-[clamp(0.6rem,1.4vw,1.45rem)] w-[clamp(0.6rem,1.4vw,1.45rem)] rounded-md transition-colors duration-300"
                  style={{
                    backgroundColor: accentColor,
                    boxShadow: `0 0 20px ${accentColor}88`,
                  }}
                />
                <span
                  className="block h-[clamp(0.6rem,1.4vw,1.45rem)] w-[clamp(0.6rem,1.4vw,1.45rem)] rounded-md transition-colors duration-300"
                  style={{
                    backgroundColor: accentColor,
                    boxShadow: `0 0 20px ${accentColor}88`,
                  }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
