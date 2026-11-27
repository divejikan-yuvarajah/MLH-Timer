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
    <div className="mx-auto w-full max-w-[min(94vw,104rem)]">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold tracking-[0.16em] uppercase text-[#95AACE] sm:text-sm">
        <span className="flex items-center gap-2.5">
          <span>Time Remaining</span>
          <span
            className="font-tech-mono rounded bg-[#06164A] px-2 py-0.5 text-sm font-bold ring-1 ring-white/10"
            style={{ color: barColor }}
          >
            {rounded}%
          </span>
        </span>

        {phase === "running" && endAtMs !== null && (
          <span className="font-tech-mono text-xs text-[#95AACE] sm:text-sm">
            Scheduled End:{" "}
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

      {/* Precision telemetry progress bar */}
      <div
        role="progressbar"
        aria-label="Competition time remaining"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rounded}
        className="relative h-3 w-full overflow-hidden rounded-full bg-[#06164A]/95 ring-1 ring-white/14"
      >
        <div
          className="h-full origin-left rounded-full transition-[transform,background-color] duration-300 ease-out"
          style={{
            width: "100%",
            transform: `scaleX(${clamped / 100})`,
            backgroundColor: barColor,
            boxShadow: `0 0 18px ${barColor}88`,
          }}
        />
      </div>
    </div>
  );
}
