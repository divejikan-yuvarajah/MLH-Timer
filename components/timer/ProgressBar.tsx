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
      ? "var(--red)"
      : warningLevel === "warn10" || warningLevel === "warn30"
        ? "var(--yellow)"
        : "var(--cyan)";

  return (
    <div className="mx-auto w-full max-w-[min(84vw,74rem)]">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold tracking-[0.14em] uppercase text-[#8498B8] sm:text-sm">
        <span className="flex items-center gap-2">
          <span>Remaining</span>
          <span
            className="font-timer font-bold text-white"
            style={{ color: barColor }}
          >
            {rounded}%
          </span>
        </span>

        {phase === "running" && endAtMs !== null && (
          <span className="font-timer text-xs text-[#8498B8] sm:text-sm">
            Scheduled End:{" "}
            <strong className="font-semibold text-white/90">
              {formatLocalClockTime(endAtMs)}
            </strong>
          </span>
        )}
        {phase === "paused" && (
          <span className="font-semibold text-[#FFDF00]">
            Clock Frozen — Press Space to Resume
          </span>
        )}
      </div>

      {/* Track */}
      <div
        role="progressbar"
        aria-label="Competition time remaining"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rounded}
        className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#06164A] ring-1 ring-white/10"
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
