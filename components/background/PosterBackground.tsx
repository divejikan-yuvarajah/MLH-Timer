"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { TimerPhase, WarningLevel } from "@/lib/timer/types";

gsap.registerPlugin(useGSAP);

interface PosterBackgroundProps {
  phase: TimerPhase;
  warningLevel: WarningLevel;
  reducedMotion: boolean;
}

/**
 * Aspect-preserving MLH Hack Day 2026 poster geometry with restrained GSAP motion:
 * - Crisp initial corner ribbon entrance on mount
 * - Slow, low-amplitude circuit trace & node pulse (auto-paused when hidden/paused/reduced-motion)
 */
export function PosterBackground({
  phase,
  warningLevel,
  reducedMotion,
}: PosterBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const ambientRef = useRef<gsap.core.Timeline | null>(null);

  const isCritical =
    warningLevel === "critical60" ||
    warningLevel === "final10" ||
    warningLevel === "warn5" ||
    warningLevel === "finished";
  const isWarning = warningLevel === "warn30" || warningLevel === "warn10";

  const traceColor = isCritical
    ? "#FF1035"
    : isWarning
      ? "#FFDF00"
      : "#00C9EF";

  useGSAP(
    () => {
      if (reducedMotion) {
        ambientRef.current?.kill();
        ambientRef.current = null;
        return;
      }

      // 1. Clean one-time architectural corner slide-in on mount
      gsap.fromTo(
        ".poster-corner-ul",
        { x: -24, y: -24, opacity: 0 },
        { x: 0, y: 0, opacity: 1, duration: 0.65, ease: "power3.out" }
      );
      gsap.fromTo(
        ".poster-corner-ur",
        { x: 24, y: -24, opacity: 0 },
        { x: 0, y: 0, opacity: 1, duration: 0.65, delay: 0.06, ease: "power3.out" }
      );
      gsap.fromTo(
        ".poster-corner-ll",
        { x: -24, y: 24, opacity: 0 },
        { x: 0, y: 0, opacity: 1, duration: 0.65, delay: 0.1, ease: "power3.out" }
      );
      gsap.fromTo(
        ".poster-corner-lr",
        { x: 24, y: 24, opacity: 0 },
        { x: 0, y: 0, opacity: 1, duration: 0.65, delay: 0.14, ease: "power3.out" }
      );

      // 2. Calm, low-amplitude circuit trace & node ambient breath
      const tl = gsap.timeline({
        repeat: -1,
        yoyo: true,
        defaults: { ease: "sine.inOut" },
      });

      tl.to(
        ".poster-node",
        {
          scale: 1.4,
          opacity: 0.9,
          transformOrigin: "center center",
          duration: 3.8,
          stagger: 0.9,
        },
        0
      ).to(
        ".poster-trace",
        {
          opacity: 0.72,
          duration: 4.2,
          stagger: 0.7,
        },
        0.4
      );

      ambientRef.current = tl;
      return () => {
        tl.kill();
        ambientRef.current = null;
      };
    },
    { scope: containerRef, dependencies: [reducedMotion] }
  );

  useEffect(() => {
    const tl = ambientRef.current;
    if (!tl) return;

    const sync = () => {
      if (document.hidden || phase === "paused") {
        tl.pause();
      } else {
        tl.play();
      }
    };

    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [phase]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{
        background:
          "radial-gradient(ellipse 85% 75% at 50% 48%, #06164A 0%, #040D2E 52%, #03091F 100%)",
      }}
    >
      {/* UPPER-LEFT: Angular cyan & cobalt corner ribbons + circuit trace */}
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="xMinYMin meet"
        className="poster-corner-ul absolute top-0 left-0 h-[clamp(7rem,18vh,14rem)] w-auto"
        fill="none"
      >
        <polygon points="0,0 300,0 228,72 0,72" fill="#00C9EF" opacity="0.88" />
        <polygon points="0,72 178,72 140,110 0,110" fill="#0066FF" opacity="0.8" />
        <polyline className="poster-trace" points="324,0 238,86 154,86" stroke="#00C9EF" strokeWidth="2" opacity="0.48" />
        <path
          className="poster-trace"
          d="M 36 132 L 36 184 L 68 212"
          stroke={traceColor}
          strokeWidth="1.5"
          opacity="0.38"
        />
        <circle className="poster-node" cx="68" cy="212" r="3.5" fill={traceColor} opacity="0.35" />
      </svg>

      {/* UPPER-RIGHT: Red angular accent + crisp 45-degree diagonal hatching */}
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="xMaxYMin meet"
        className="poster-corner-ur absolute top-0 right-0 h-[clamp(7rem,18vh,14rem)] w-auto"
        fill="none"
      >
        <defs>
          <pattern
            id="posterRedHatch"
            x="0"
            y="0"
            width="12"
            height="12"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1="0" y1="0" x2="0" y2="12" stroke="#FF1035" strokeWidth="1.4" strokeOpacity="0.48" />
          </pattern>
        </defs>
        <polygon points="60,0 360,0 360,175 195,10" fill="url(#posterRedHatch)" />
        <polygon points="150,0 360,0 360,132 238,10" fill="#FF1035" opacity="0.92" />
        <polyline className="poster-trace" points="108,0 234,126 360,126" stroke="#FF1035" strokeWidth="2" opacity="0.5" />
        <circle className="poster-node" cx="234" cy="126" r="3.5" fill="#FF1035" opacity="0.4" />
      </svg>

      {/* LOWER-LEFT: Golden yellow angular corner bevel */}
      <svg
        viewBox="0 0 320 200"
        preserveAspectRatio="xMinYMax meet"
        className="poster-corner-ll absolute bottom-0 left-0 h-[clamp(6.5rem,17vh,13rem)] w-auto"
        fill="none"
      >
        <polygon points="0,70 130,200 0,200" fill="#FFDF00" opacity="0.94" />
        <polyline className="poster-trace" points="0,36 164,200" stroke="#FFDF00" strokeWidth="2" opacity="0.52" />
        <path
          className="poster-trace"
          d="M 28 24 L 28 52 L 176 200"
          stroke={traceColor}
          strokeWidth="1.5"
          opacity="0.32"
        />
        <circle className="poster-node" cx="28" cy="24" r="3.5" fill={traceColor} opacity="0.35" />
      </svg>

      {/* LOWER-RIGHT: Cobalt & cyan angular corner bevel */}
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="xMaxYMax meet"
        className="poster-corner-lr absolute right-0 bottom-0 h-[clamp(7rem,18vh,14rem)] w-auto"
        fill="none"
      >
        <polygon points="120,220 360,220 360,72 212,220" fill="#0066FF" opacity="0.82" />
        <polygon points="205,220 360,220 360,118 258,220" fill="#00C9EF" opacity="0.88" />
        <polyline className="poster-trace" points="68,220 224,64 360,64" stroke="#00C9EF" strokeWidth="2" opacity="0.5" />
        <circle className="poster-node" cx="224" cy="64" r="3.5" fill={traceColor} opacity="0.4" />
      </svg>
    </div>
  );
}
