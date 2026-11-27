import { formatLocalClockTime } from "@/lib/timer/format";
import type { TimerPhase, WarningLevel } from "@/lib/timer/types";

interface ProgressBarProps {
  progressPercent: number;
  warningLevel: WarningLevel;
  phase: TimerPhase;
  endAtMs: number | null;
}

export function ProgressBar({
  progressPercent,
  warningLevel,
  phase,
  endAtMs,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, progressPercent));
  const rounded = Math.round(clamped);

  const barColor =
    warningLevel === "critical60" ||
    warningLevel === "final10" ||
    warningLevel === "warn5" ||
    warningLevel === "finished"
      ? "#FF1035"
      : warningLevel === "warn10" || warningLevel === "warn30"
        ? "#FFDF00"
        : "#00C9EF";

  return (
    <div className="mx-auto w-full max-w-[min(96vw,116rem)]">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold tracking-[0.16em] uppercase text-[#8498B8] sm:text-sm">
        <span className="flex items-center gap-2">
          <span>Remaining</span>
          <span className="font-tech-mono font-bold" style={{ color: barColor }}>
            {rounded}%
          </span>
        </span>

        {phase === "running" && endAtMs !== null && (
          <span className="font-tech-mono text-xs text-[#8498B8] sm:text-sm">
            Ends at{" "}
            <strong className="font-bold text-white">
              {formatLocalClockTime(endAtMs)}
            </strong>
          </span>
        )}
        {phase === "paused" && (
          <span className="font-bold text-[#FFDF00]">
            Clock Frozen — Press Space to Resume
          </span>
        )}
      </div>

      {/* Flat precision track & fill */}
      <div
        role="progressbar"
        aria-label="Competition time remaining"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rounded}
        className="relative h-2 w-full overflow-hidden rounded-full bg-[#06164A]"
      >
        <div
          className="h-full origin-left rounded-full transition-[transform,background-color] duration-300 ease-out"
          style={{
            width: "100%",
            transform: `scaleX(${clamped / 100})`,
            backgroundColor: barColor,
          }}
        />
      </div>
    </div>
  );
}
