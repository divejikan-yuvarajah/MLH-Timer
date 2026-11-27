"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { MOTION_SPEC } from "@/config/theme";
import type { TimerPhase, WarningLevel } from "@/lib/timer/types";

gsap.registerPlugin(useGSAP);

interface PosterBackgroundProps {
  phase: TimerPhase;
  warningLevel: WarningLevel;
  reducedMotion: boolean;
}

export function PosterBackground({
  phase,
  warningLevel,
  reducedMotion,
}: PosterBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const ambientTimelineRef = useRef<gsap.core.Timeline | null>(null);

  const isCritical =
    warningLevel === "critical60" ||
    warningLevel === "final10" ||
    warningLevel === "finished";
  const isWarning = warningLevel === "warn30" || warningLevel === "warn10";
  const isWarn5 = warningLevel === "warn5";

  const circuitColor =
    isCritical || isWarn5 ? "#F41F45" : isWarning ? "#FBBF24" : "#00D4FF";

  const horizonGlow =
    isCritical || isWarn5
      ? "rgba(244, 31, 69, 0.17)"
      : isWarning
        ? "rgba(251, 191, 36, 0.14)"
        : "rgba(37, 99, 235, 0.22)";

  useGSAP(
    () => {
      if (reducedMotion) {
        ambientTimelineRef.current?.kill();
        ambientTimelineRef.current = null;
        return;
      }

      const tl = gsap.timeline({
        repeat: -1,
        defaults: { ease: "none" },
      });

      tl.fromTo(
        ".bg-data-packet-l",
        { strokeDashoffset: 560 },
        { strokeDashoffset: -560, duration: 7.2, stagger: 1.5 },
        0
      )
        .fromTo(
          ".bg-data-packet-r",
          { strokeDashoffset: -560 },
          { strokeDashoffset: 560, duration: 7.2, stagger: 1.5 },
          0.4
        )
        .fromTo(
          ".bg-data-packet-h",
          { strokeDashoffset: 700 },
          { strokeDashoffset: -700, duration: 8.6, stagger: 2.0 },
          0.8
        );

      const breath = gsap.timeline({
        repeat: -1,
        yoyo: true,
        defaults: { ease: MOTION_SPEC.ambientCycle.ease },
      });

      breath
        .to(".bg-ambient-plane", { opacity: 0.85, duration: 8 }, 0)
        .to(
          ".bg-circuit-node",
          {
            scale: 1.45,
            opacity: 0.95,
            transformOrigin: "center center",
            duration: 3.2,
            stagger: 0.45,
          },
          0.3
        );

      const master = gsap.timeline();
      master.add(tl, 0).add(breath, 0);
      ambientTimelineRef.current = master;

      return () => {
        master.kill();
        ambientTimelineRef.current = null;
      };
    },
    { scope: containerRef, dependencies: [reducedMotion] }
  );

  useEffect(() => {
    const tl = ambientTimelineRef.current;
    if (!tl) return;

    const syncPlayback = () => {
      if (document.hidden || phase === "paused") {
        tl.pause();
      } else {
        tl.play();
      }
    };

    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      document.removeEventListener("visibilitychange", syncPlayback);
    };
  }, [phase]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{
        background: `radial-gradient(ellipse 84% 70% at 50% 46%, ${horizonGlow} 0%, rgba(16, 33, 78, 0.82) 34%, #09132B 68%, #060B1A 100%)`,
      }}
    >
      {/* Full-stage architectural sapphire-cobalt planes & animated PCB traces */}
      <svg
        viewBox="0 0 1920 1080"
        preserveAspectRatio="none"
        className="h-full w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="planeSapphireL" x1="0" y1="0" x2="720" y2="1080" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#162E6E" stopOpacity="0.58" />
            <stop offset="55%" stopColor="#0B183B" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#10214E" stopOpacity="0.52" />
          </linearGradient>

          <linearGradient id="planeSapphireR" x1="1920" y1="0" x2="1200" y2="1080" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#162E6E" stopOpacity="0.58" />
            <stop offset="55%" stopColor="#0B183B" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#10214E" stopOpacity="0.52" />
          </linearGradient>

          <linearGradient id="cyanRibbonUL" x1="0" y1="0" x2="420" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00D4FF" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>

          <linearGradient id="blueRibbonLR" x1="1480" y1="840" x2="1920" y2="1080" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#00D4FF" />
          </linearGradient>

          <linearGradient id="redCornerUR" x1="1580" y1="0" x2="1920" y2="230" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F41F45" />
            <stop offset="100%" stopColor="#B80C2F" />
          </linearGradient>

          <linearGradient id="goldCornerLL" x1="0" y1="840" x2="320" y2="1080" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>

          <pattern id="techDots" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.4" fill="#00D4FF" fillOpacity="0.26" />
          </pattern>

          <pattern id="microGrid" x="0" y="0" width="64" height="64" patternUnits="userSpaceOnUse">
            <path d="M 64 0 L 0 0 0 64" stroke="#60A5FA" strokeOpacity="0.06" strokeWidth="1" />
          </pattern>

          <pattern id="redDiagLines" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="14" stroke="#F41F45" strokeWidth="1.5" strokeOpacity="0.48" />
          </pattern>
        </defs>

        {/* Subtle technical engineering micro-grid */}
        <rect x="0" y="0" width="1920" height="1080" fill="url(#microGrid)" />

        {/* Architectural angled sapphire depth planes */}
        <polygon
          className="bg-ambient-plane"
          points="0,0 700,0 410,1080 0,1080"
          fill="url(#planeSapphireL)"
          opacity="0.62"
        />
        <polygon
          className="bg-ambient-plane"
          points="1220,0 1920,0 1920,1080 1510,1080"
          fill="url(#planeSapphireR)"
          opacity="0.62"
        />

        {/* Dot matrices anchoring outer wings */}
        <rect x="34" y="300" width="144" height="290" fill="url(#techDots)" opacity="0.7" />
        <rect x="1742" y="420" width="144" height="290" fill="url(#techDots)" opacity="0.7" />

        {/* UPPER-LEFT: Sleek Cyan & Royal Cobalt geometric corner ribbon */}
        <g>
          <polygon points="0,0 320,0 240,80 0,80" fill="url(#cyanRibbonUL)" opacity="0.88" />
          <polygon points="0,80 190,80 150,120 0,120" fill="#2563EB" opacity="0.72" />
          <polyline points="342,0 250,92 162,92" stroke="#00D4FF" strokeWidth="2.5" opacity="0.85" />
        </g>

        {/* TOP-RIGHT: Refined Swiss Crimson angular accent + diagonal linework */}
        <g>
          <polygon points="1580,0 1920,0 1920,210 1740,30" fill="url(#redDiagLines)" opacity="0.85" />
          <polygon points="1680,0 1920,0 1920,150 1775,5" fill="url(#redCornerUR)" opacity="0.92" />
          <polyline points="1620,0 1765,145 1920,145" stroke="#F41F45" strokeWidth="2.4" opacity="0.82" />
        </g>

        {/* LOWER-LEFT: Champagne Gold angular bevel */}
        <g>
          <polygon points="0,895 140,1035 140,1080 0,1080" fill="url(#goldCornerLL)" opacity="0.92" />
          <polyline points="0,858 176,1034 318,1034" stroke="#FBBF24" strokeWidth="2.5" opacity="0.86" />
        </g>

        {/* LOWER-RIGHT: Cobalt & Ice Cyan angular corner ribbon */}
        <g>
          <polygon points="1640,1080 1920,1080 1920,920 1755,1080" fill="url(#blueRibbonLR)" opacity="0.88" />
          <polyline points="1520,1080 1705,895 1920,895" stroke="#00D4FF" strokeWidth="2.4" opacity="0.8" />
        </g>

        {/* BASE PCB CIRCUIT TRACES */}
        <g
          className="transition-colors duration-700"
          stroke={circuitColor}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M 46 190 L 46 375 L 92 421 L 92 640 L 48 684 L 48 800" opacity="0.38" />
          <path d="M 114 170 L 114 310 L 158 354 L 158 510 L 122 546 L 122 720" opacity="0.28" />
          <path d="M 1872 210 L 1872 410 L 1826 456 L 1826 690 L 1870 734 L 1870 845" opacity="0.38" />
          <path d="M 1804 250 L 1804 380 L 1758 426 L 1758 590 L 1794 626 L 1794 795" opacity="0.28" />
          <path d="M 420 26 L 670 26 L 696 52 L 1224 52 L 1250 26 L 1500 26" opacity="0.34" />
          <path d="M 350 1054 L 650 1054 L 676 1028 L 1244 1028 L 1270 1054 L 1490 1054" opacity="0.34" />
        </g>

        {/* GSAP ANIMATED TRAVELLING DATA PACKETS */}
        {!reducedMotion && (
          <g
            className="transition-colors duration-700"
            stroke={circuitColor}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              className="bg-data-packet-l"
              d="M 46 190 L 46 375 L 92 421 L 92 640 L 48 684 L 48 800"
              strokeDasharray="72 620"
              opacity="0.92"
            />
            <path
              className="bg-data-packet-l"
              d="M 114 170 L 114 310 L 158 354 L 158 510 L 122 546 L 122 720"
              strokeDasharray="58 620"
              opacity="0.72"
            />
            <path
              className="bg-data-packet-r"
              d="M 1872 210 L 1872 410 L 1826 456 L 1826 690 L 1870 734 L 1870 845"
              strokeDasharray="72 620"
              opacity="0.92"
            />
            <path
              className="bg-data-packet-r"
              d="M 1804 250 L 1804 380 L 1758 426 L 1758 590 L 1794 626 L 1794 795"
              strokeDasharray="58 620"
              opacity="0.72"
            />
            <path
              className="bg-data-packet-h"
              d="M 420 26 L 670 26 L 696 52 L 1224 52 L 1250 26 L 1500 26"
              strokeDasharray="100 980"
              opacity="0.82"
            />
            <path
              className="bg-data-packet-h"
              d="M 350 1054 L 650 1054 L 676 1028 L 1244 1028 L 1270 1054 L 1490 1054"
              strokeDasharray="100 980"
              opacity="0.82"
            />
          </g>
        )}

        {/* Circuit terminal nodes */}
        <g fill={circuitColor}>
          <circle className="bg-circuit-node" cx="46" cy="190" r="4" opacity="0.7" />
          <circle className="bg-circuit-node" cx="92" cy="530" r="3.5" opacity="0.65" />
          <circle className="bg-circuit-node" cx="1872" cy="210" r="4" opacity="0.7" />
          <circle className="bg-circuit-node" cx="1826" cy="570" r="3.5" opacity="0.65" />
          <circle className="bg-circuit-node" cx="420" cy="26" r="3.5" opacity="0.65" />
          <circle className="bg-circuit-node" cx="1500" cy="26" r="3.5" opacity="0.65" />
        </g>
      </svg>
    </div>
  );
}
