"use client";

interface CountdownRingProps {
  /** Fraction remaining between 0 and 1 */
  progress: number;
  /** Primary stroke color */
  accentColor: string;
  /** Track color */
  secondaryColor?: string;
}

const RADIUS = 212;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function CountdownRing({
  progress,
  accentColor,
  secondaryColor = "rgba(0, 201, 239, 0.16)",
}: CountdownRingProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const dashOffset = CIRCUMFERENCE * (1 - clamped);

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 480 480"
      className="h-[clamp(20rem,min(74vw,68dvh),46rem)] w-[clamp(20rem,min(74vw,68dvh),46rem)] overflow-visible"
      fill="none"
    >
      {/* Outer precision telemetry dial ticks */}
      <circle
        cx="240"
        cy="240"
        r="234"
        stroke="rgba(132, 152, 184, 0.24)"
        strokeWidth="1.5"
        strokeDasharray="2 10"
      />

      {/* Subtle inner decorative ring */}
      <circle
        cx="240"
        cy="240"
        r="186"
        stroke={accentColor}
        strokeOpacity="0.16"
        strokeWidth="1.25"
        strokeDasharray="10 14"
      />

      {/* Base progress track */}
      <circle
        cx="240"
        cy="240"
        r={RADIUS}
        stroke={secondaryColor}
        strokeWidth="8"
      />

      {/* Active high-impact progress arc */}
      <circle
        cx="240"
        cy="240"
        r={RADIUS}
        stroke={accentColor}
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={dashOffset}
        transform="rotate(-90 240 240)"
        style={{
          filter: `drop-shadow(0 0 12px ${accentColor}77)`,
          transition: "stroke 220ms ease, stroke-dashoffset 100ms linear",
        }}
      />

      {/* Cardinal broadcast brackets */}
      <g stroke={accentColor} strokeWidth="3" opacity="0.82">
        <line x1="240" y1="2" x2="240" y2="18" />
        <line x1="240" y1="462" x2="240" y2="478" />
        <line x1="2" y1="240" x2="18" y2="240" />
        <line x1="462" y1="240" x2="478" y2="240" />
      </g>
    </svg>
  );
}
