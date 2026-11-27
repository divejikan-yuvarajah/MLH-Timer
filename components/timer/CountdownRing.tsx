"use client";

import type { RefObject } from "react";

interface CountdownRingProps {
  /** Fraction remaining between 0 and 1 */
  progress: number;
  /** Primary stroke color */
  accentColor: string;
  /** Track color */
  secondaryColor?: string;
  /** Optional ref for GSAP beat shockwave ring */
  shockwaveRef?: RefObject<SVGCircleElement | null>;
  /** Optional ref for GSAP cardinal ticks snap */
  ticksRef?: RefObject<SVGGElement | null>;
}

const RADIUS = 214;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function CountdownRing({
  progress,
  accentColor,
  secondaryColor = "rgba(132, 152, 184, 0.2)",
  shockwaveRef,
  ticksRef,
}: CountdownRingProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const dashOffset = CIRCUMFERENCE * (1 - clamped);

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 480 480"
      className="h-[clamp(22rem,min(78vw,72dvh),50rem)] w-[clamp(22rem,min(78vw,72dvh),50rem)] overflow-visible"
      fill="none"
    >
      {/* Concentric beat shockwave ring animated by GSAP on each tick */}
      <circle
        ref={shockwaveRef}
        cx="240"
        cy="240"
        r={RADIUS}
        stroke={accentColor}
        strokeWidth="3"
        opacity="0"
      />

      {/* Clean track */}
      <circle
        cx="240"
        cy="240"
        r={RADIUS}
        stroke={secondaryColor}
        strokeWidth="7"
      />

      {/* Active precision arc — crisp solid vector */}
      <circle
        cx="240"
        cy="240"
        r={RADIUS}
        stroke={accentColor}
        strokeWidth="8"
        strokeLinecap="butt"
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={dashOffset}
        transform="rotate(-90 240 240)"
        style={{
          transition: "stroke 200ms ease, stroke-dashoffset 100ms linear",
        }}
      />

      {/* Four Swiss chronometer cardinal ticks */}
      <g ref={ticksRef} stroke={accentColor} strokeWidth="2.5" opacity="0.75">
        <line x1="240" y1="6" x2="240" y2="20" />
        <line x1="240" y1="460" x2="240" y2="474" />
        <line x1="6" y1="240" x2="20" y2="240" />
        <line x1="460" y1="240" x2="474" y2="240" />
      </g>
    </svg>
  );
}
