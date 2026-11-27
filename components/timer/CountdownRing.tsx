"use client";

interface CountdownRingProps {
  /** Fraction remaining between 0 and 1 */
  progress: number;
  /** Stroke color */
  accentColor: string;
  /** Secondary subtle accent */
  secondaryColor?: string;
}

const RADIUS = 188;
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
      viewBox="0 0 420 420"
      className="h-[clamp(16rem,min(62vw,58dvh),34rem)] w-[clamp(16rem,min(62vw,58dvh),34rem)] overflow-visible"
      fill="none"
    >
      {/* Outer precision telemetry ring */}
      <circle
        cx="210"
        cy="210"
        r="204"
        stroke="rgba(132, 152, 184, 0.18)"
        strokeWidth="1"
        strokeDasharray="3 11"
      />

      {/* Base track */}
      <circle
        cx="210"
        cy="210"
        r={RADIUS}
        stroke={secondaryColor}
        strokeWidth="6"
      />

      {/* Active progress arc */}
      <circle
        cx="210"
        cy="210"
        r={RADIUS}
        stroke={accentColor}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={dashOffset}
        transform="rotate(-90 210 210)"
        style={{
          transition: "stroke 240ms ease, stroke-dashoffset 110ms linear",
        }}
      />

      {/* Cardinal broadcast alignment ticks */}
      <g stroke={accentColor} strokeWidth="2.5" opacity="0.65">
        <line x1="210" y1="6" x2="210" y2="18" />
        <line x1="210" y1="402" x2="210" y2="414" />
        <line x1="6" y1="210" x2="18" y2="210" />
        <line x1="402" y1="210" x2="414" y2="210" />
      </g>
    </svg>
  );
}
