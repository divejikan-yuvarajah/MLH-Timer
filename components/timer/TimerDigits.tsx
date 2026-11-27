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

  const digitColor = isPaused
    ? "#DCE6F7"
    : isCritical
      ? "var(--red)"
      : isWarn10
        ? "#FFF9D6"
        : "var(--white)";

  const accentColor = isPaused
    ? "#FFDF00"
    : isCritical || isWarn5
      ? "#FF1035"
      : isWarn10 || isWarn30
        ? "#FFDF00"
        : "#00C9EF";

  const borderColor = isPaused
    ? "rgba(255, 223, 0, 0.35)"
    : isCritical || isWarn5
      ? "rgba(255, 16, 53, 0.48)"
      : isWarn10 || isWarn30
        ? "rgba(255, 223, 0, 0.4)"
        : "rgba(0, 201, 239, 0.28)";

  const digitGlow = isPaused
    ? "none"
    : isCritical
      ? "0 0 36px rgba(255, 16, 53, 0.38)"
      : isWarn10
        ? "0 0 28px rgba(255, 223, 0, 0.25)"
        : "0 6px 32px rgba(0, 201, 239, 0.16)";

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
      <div className="grid w-full max-w-[min(94vw,106rem)] grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-x-[clamp(0.45rem,1.4vw,1.75rem)]">
        {groups.map((group, idx) => (
          <div key={group.label} className="contents">
            {/* Recessed broadcast telemetry chamber for each HH / MM / SS pair */}
            <div
              className="mlh-digit-chamber relative flex flex-col items-center justify-center rounded-2xl border px-[clamp(0.4rem,1.5vw,2rem)] pt-[clamp(0.65rem,2.4vh,2rem)] pb-[clamp(0.55rem,1.8vh,1.5rem)] transition-colors duration-500 sm:rounded-3xl"
              style={{ borderColor }}
            >
              {/* Top precision lighting accent line */}
              <span
                aria-hidden="true"
                className="absolute inset-x-[16%] top-0 h-[2.5px] rounded-full transition-colors duration-500"
                style={{ backgroundColor: accentColor, opacity: 0.85 }}
              />

              <span
                className="font-timer timer-digits-hero inline-block min-w-[2ch] text-center font-black transition-colors duration-300"
                style={{ color: digitColor, textShadow: digitGlow }}
              >
                {group.value}
              </span>

              <span
                className="font-display mt-[clamp(0.35rem,1.2vh,1rem)] text-[clamp(0.68rem,1.25vw,1.15rem)] font-extrabold tracking-[0.3em] uppercase transition-colors duration-300"
                style={{
                  color: isCritical
                    ? "rgba(255, 107, 130, 0.95)"
                    : isWarn10 || isWarn30
                      ? "rgba(255, 223, 0, 0.88)"
                      : "#96ACD0",
                }}
              >
                {group.label}
              </span>
            </div>

            {/* Precision colon separator */}
            {idx < 2 && (
              <div
                aria-hidden="true"
                className="flex flex-col items-center justify-center gap-[clamp(0.65rem,2.6vh,2.5rem)] pb-[clamp(1.1rem,2.6vh,2.4rem)]"
              >
                <span
                  className="block h-[clamp(0.55rem,1.45vw,1.55rem)] w-[clamp(0.55rem,1.45vw,1.55rem)] rounded-sm transition-colors duration-300"
                  style={{
                    backgroundColor: accentColor,
                    boxShadow: `0 0 18px ${accentColor}66`,
                  }}
                />
                <span
                  className="block h-[clamp(0.55rem,1.45vw,1.55rem)] w-[clamp(0.55rem,1.45vw,1.55rem)] rounded-sm transition-colors duration-300"
                  style={{
                    backgroundColor: accentColor,
                    boxShadow: `0 0 18px ${accentColor}66`,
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
