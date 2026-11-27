import type { FormattedHMS, TimerPhase, WarningLevel } from "@/lib/timer/types";

interface TimerDigitsProps {
  formatted: FormattedHMS;
  phase: TimerPhase;
  warningLevel: WarningLevel;
  compact?: boolean;
}

export function TimerDigits({
  formatted,
  phase,
  warningLevel,
  compact = false,
}: TimerDigitsProps) {
  const isPaused = phase === "paused";
  const isCritical = warningLevel === "critical60" || warningLevel === "final10";
  const isWarn5 = warningLevel === "warn5";
  const isWarn10 = warningLevel === "warn10";
  const isWarn30 = warningLevel === "warn30";

  const digitColor = isPaused
    ? "#DCE6F7"
    : isCritical
      ? "var(--red)"
      : isWarn10
        ? "#FFF9D6"
        : "var(--white)";

  const colonColor = isPaused
    ? "var(--muted)"
    : isCritical || isWarn5
      ? "var(--red)"
      : isWarn10 || isWarn30
        ? "var(--yellow)"
        : "var(--cyan)";

  const labelColor = isCritical
    ? "rgba(255, 16, 53, 0.85)"
    : isWarn10 || isWarn30
      ? "rgba(255, 223, 0, 0.8)"
      : "var(--muted)";

  const sizeClass = compact
    ? "timer-digits-hero timer-digits-hero--compact"
    : "timer-digits-hero";

  return (
    <div
      className="flex flex-col items-center justify-center select-none"
      aria-label={`Time remaining: ${formatted.hours} hours, ${formatted.minutes} minutes, ${formatted.seconds} seconds`}
    >
      <div
        className={`font-timer inline-grid grid-cols-[minmax(2ch,auto)_auto_minmax(2ch,auto)_auto_minmax(2ch,auto)] items-baseline gap-x-[clamp(0.15rem,1.2vw,1.25rem)] font-bold transition-colors duration-300 ${sizeClass}`}
        style={{ color: digitColor }}
      >
        {/* Hours group */}
        <div className="flex flex-col items-center">
          <span className="inline-block min-w-[2ch] text-center">{formatted.hours}</span>
          <span
            className="font-display mt-[clamp(0.35rem,1.2vh,1rem)] text-[clamp(0.65rem,1.1vw,1rem)] font-bold tracking-[0.26em] uppercase"
            style={{ color: labelColor }}
          >
            HOURS
          </span>
        </div>

        {/* Colon 1 */}
        <span
          aria-hidden="true"
          className="inline-block w-[0.6ch] -translate-y-[0.06em] text-center font-semibold transition-colors duration-300"
          style={{ color: colonColor }}
        >
          :
        </span>

        {/* Minutes group */}
        <div className="flex flex-col items-center">
          <span className="inline-block min-w-[2ch] text-center">{formatted.minutes}</span>
          <span
            className="font-display mt-[clamp(0.35rem,1.2vh,1rem)] text-[clamp(0.65rem,1.1vw,1rem)] font-bold tracking-[0.26em] uppercase"
            style={{ color: labelColor }}
          >
            MINUTES
          </span>
        </div>

        {/* Colon 2 */}
        <span
          aria-hidden="true"
          className="inline-block w-[0.6ch] -translate-y-[0.06em] text-center font-semibold transition-colors duration-300"
          style={{ color: colonColor }}
        >
          :
        </span>

        {/* Seconds group */}
        <div className="flex flex-col items-center">
          <span className="inline-block min-w-[2ch] text-center">{formatted.seconds}</span>
          <span
            className="font-display mt-[clamp(0.35rem,1.2vh,1rem)] text-[clamp(0.65rem,1.1vw,1rem)] font-bold tracking-[0.26em] uppercase"
            style={{ color: labelColor }}
          >
            SECONDS
          </span>
        </div>
      </div>
    </div>
  );
}
