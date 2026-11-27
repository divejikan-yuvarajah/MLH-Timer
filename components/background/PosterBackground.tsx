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
    isCritical || isWarn5 ? "#FF1035" : isWarning ? "#FFDF00" : "#00C9EF";

  const horizonGlow =
    isCritical || isWarn5
      ? "rgba(255, 16, 53, 0.14)"
      : isWarning
        ? "rgba(255, 223, 0, 0.11)"
        : "rgba(0, 201, 239, 0.14)";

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

      // Travelling light packets along PCB circuit traces (60 FPS strokeDashoffset)
      tl.fromTo(
        ".bg-data-packet-l",
        { strokeDashoffset: 560 },
        { strokeDashoffset: -560, duration: 7.5, stagger: 1.6 },
        0
      )
        .fromTo(
          ".bg-data-packet-r",
          { strokeDashoffset: -560 },
          { strokeDashoffset: 560, duration: 7.5, stagger: 1.6 },
          0.4
        )
        .fromTo(
          ".bg-data-packet-h",
          { strokeDashoffset: 700 },
          { strokeDashoffset: -700, duration: 9, stagger: 2.2 },
          0.8
        );

      // Slow breathing ambient architectural depth & nodes
      const breath = gsap.timeline({
        repeat: -1,
        yoyo: true,
        defaults: { ease: MOTION_SPEC.ambientCycle.ease },
      });

      breath
        .to(".bg-ambient-plane", { opacity: 0.78, duration: 8 }, 0)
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
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
      style={{
        background: `radial-gradient(ellipse 86% 72% at 50% 48%, ${horizonGlow} 0%, rgba(6, 22, 74, 0.85) 36%, #040D2C 66%, #03091F 100%)`,
      }}
    >
      <svg
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="planeNavyL" x1="0" y1="0" x2="680" y2="1080" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#071B5B" stopOpacity="0.82" />
            <stop offset="55%" stopColor="#040E31" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#06164A" stopOpacity="0.72" />
          </linearGradient>

          <linearGradient id="planeNavyR" x1="1920" y1="0" x2="1240" y2="1080" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#071B5B" stopOpacity="0.82" />
            <stop offset="55%" stopColor="#040E31" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#06164A" stopOpacity="0.72" />
          </linearGradient>

          <linearGradient id="cyanRibbonUL" x1="0" y1="0" x2="480" y2="300" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00C9EF" />
            <stop offset="100%" stopColor="#0066FF" />
          </linearGradient>

          <linearGradient id="blueRibbonLR" x1="1420" y1="780" x2="1920" y2="1080" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0066FF" />
            <stop offset="100%" stopColor="#00C9EF" />
          </linearGradient>

          <linearGradient id="redCornerUR" x1="1540" y1="0" x2="1920" y2="280" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF1035" />
            <stop offset="100%" stopColor="#B50725" />
          </linearGradient>

          <linearGradient id="yellowCornerLL" x1="0" y1="800" x2="360" y2="1080" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFDF00" />
            <stop offset="100%" stopColor="#CFA100" />
          </linearGradient>

          <pattern id="techDots" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.4" fill="#00C9EF" fillOpacity="0.25" />
          </pattern>

          <pattern id="microGrid" x="0" y="0" width="64" height="64" patternUnits="userSpaceOnUse">
            <path d="M 64 0 L 0 0 0 64" stroke="#00C9EF" strokeOpacity="0.045" strokeWidth="1" />
          </pattern>

          <pattern id="redDiagLines" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="14" stroke="#FF1035" strokeWidth="1.5" strokeOpacity="0.48" />
          </pattern>
        </defs>

        {/* Subtle full-stage technical micro-grid */}
        <rect x="0" y="0" width="1920" height="1080" fill="url(#microGrid)" />

        {/* Architectural angled navy stage planes */}
        <polygon
          className="bg-ambient-plane"
          points="0,0 720,0 410,1080 0,1080"
          fill="url(#planeNavyL)"
          opacity="0.54"
        />
        <polygon
          className="bg-ambient-plane"
          points="1220,0 1920,0 1920,1080 1510,1080"
          fill="url(#planeNavyR)"
          opacity="0.54"
        />

        {/* Subtle geometric edge framing bevels */}
        <polyline points="20,240 20,840" stroke="#00C9EF" strokeOpacity="0.16" strokeWidth="1.5" />
        <polyline points="1900,240 1900,840" stroke="#00C9EF" strokeOpacity="0.16" strokeWidth="1.5" />

        {/* Technical dot matrices anchoring empty left/right wings */}
        <rect x="38" y="310" width="154" height="286" fill="url(#techDots)" opacity="0.72" />
        <rect x="1728" y="420" width="154" height="286" fill="url(#techDots)" opacity="0.72" />

        {/* UPPER-LEFT: Bold angular cyan & cobalt blue corner ribbons */}
        <g>
          <polygon points="0,0 460,0 340,120 0,120" fill="#06164A" />
          <polygon points="0,0 388,0 296,92 0,92" fill="url(#cyanRibbonUL)" opacity="0.95" />
          <polygon points="0,92 250,92 200,142 0,142" fill="#0066FF" opacity="0.86" />
          <polygon points="0,142 132,142 100,174 0,174" fill="#00C9EF" opacity="0.6" />
          <polyline points="410,0 308,102 212,102" stroke="#00C9EF" strokeWidth="2.5" opacity="0.9" />
          <polyline points="0,202 152,202 210,144" stroke="#0066FF" strokeWidth="2" opacity="0.75" />
        </g>

        {/* TOP-RIGHT: Red angular accent + diagonal linework */}
        <g>
          <polygon points="1510,0 1920,0 1920,255 1720,55" fill="url(#redDiagLines)" opacity="0.9" />
          <polygon points="1620,0 1920,0 1920,198 1742,20" fill="url(#redCornerUR)" opacity="0.96" />
          <polygon points="1750,0 1920,0 1920,104 1816,0" fill="#FF1035" />
          <polyline points="1565,0 1738,173 1920,173" stroke="#FF1035" strokeWidth="2.5" opacity="0.82" />
          <line x1="1485" y1="0" x2="1700" y2="215" stroke="#FF1035" strokeWidth="1.5" strokeDasharray="8 8" opacity="0.55" />
        </g>

        {/* LOWER-LEFT: Golden yellow angular corner accent */}
        <g>
          <polygon points="0,840 170,1010 170,1080 0,1080" fill="url(#yellowCornerLL)" opacity="0.96" />
          <polygon points="0,928 152,1080 0,1080" fill="#FFDF00" />
          <polyline points="0,802 196,998 345,998" stroke="#FFDF00" strokeWidth="2.5" opacity="0.88" />
          <polyline points="0,762 148,910 148,958" stroke="#00C9EF" strokeWidth="1.6" opacity="0.55" />
        </g>

        {/* LOWER-RIGHT: Angular blue & cyan corner ribbons */}
        <g>
          <polygon points="1540,1080 1920,1080 1920,852 1670,1080" fill="#06164A" />
          <polygon points="1605,1080 1920,1080 1920,904 1725,1080" fill="url(#blueRibbonLR)" opacity="0.92" />
          <polygon points="1715,1080 1920,1080 1920,964 1805,1080" fill="#00C9EF" opacity="0.88" />
          <polyline points="1450,1080 1668,862 1920,862" stroke="#00C9EF" strokeWidth="2.5" opacity="0.82" />
          <polyline points="1530,1080 1708,902 1865,902" stroke="#0066FF" strokeWidth="2" opacity="0.7" />
        </g>

        {/* BASE CIRCUIT BOARD PATHS (rich wing traces leaving central digit corridor ultra-clean) */}
        <g
          className="transition-colors duration-700"
          stroke={circuitColor}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Left wing traces */}
          <path d="M 48 232 L 48 375 L 94 421 L 94 630 L 52 672 L 52 752" opacity="0.32" />
          <path d="M 118 202 L 118 308 L 164 354 L 164 495 L 128 531 L 128 690" opacity="0.24" />
          <path d="M 164 410 L 238 410 L 266 438" opacity="0.22" />
          <path d="M 122 720 L 122 812 L 172 862 L 290 862" opacity="0.28" />

          {/* Right wing traces */}
          <path d="M 1868 242 L 1868 408 L 1822 454 L 1822 680 L 1866 724 L 1866 822" opacity="0.32" />
          <path d="M 1798 282 L 1798 378 L 1752 424 L 1752 575 L 1788 611 L 1788 785" opacity="0.24" />
          <path d="M 1752 505 L 1678 505 L 1650 533" opacity="0.22" />
          <path d="M 1785 742 L 1785 818 L 1725 878 L 1590 878" opacity="0.28" />

          {/* Top & bottom HUD coordinate rails */}
          <path d="M 452 32 L 664 32 L 690 58 L 1230 58 L 1256 32 L 1468 32" opacity="0.3" />
          <path d="M 366 1048 L 650 1048 L 676 1022 L 1244 1022 L 1270 1048 L 1442 1048" opacity="0.3" />
        </g>

        {/* GSAP ANIMATED TRAVELLING DATA PACKETS OVER CIRCUIT PATHS */}
        {!reducedMotion && (
          <g
            className="transition-colors duration-700"
            stroke={circuitColor}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              className="bg-data-packet-l"
              d="M 48 232 L 48 375 L 94 421 L 94 630 L 52 672 L 52 752"
              strokeDasharray="68 620"
              opacity="0.88"
            />
            <path
              className="bg-data-packet-l"
              d="M 118 202 L 118 308 L 164 354 L 164 495 L 128 531 L 128 690"
              strokeDasharray="54 620"
              opacity="0.7"
            />
            <path
              className="bg-data-packet-r"
              d="M 1868 242 L 1868 408 L 1822 454 L 1822 680 L 1866 724 L 1866 822"
              strokeDasharray="68 620"
              opacity="0.88"
            />
            <path
              className="bg-data-packet-r"
              d="M 1798 282 L 1798 378 L 1752 424 L 1752 575 L 1788 611 L 1788 785"
              strokeDasharray="54 620"
              opacity="0.7"
            />
            <path
              className="bg-data-packet-h"
              d="M 452 32 L 664 32 L 690 58 L 1230 58 L 1256 32 L 1468 32"
              strokeDasharray="96 980"
              opacity="0.78"
            />
            <path
              className="bg-data-packet-h"
              d="M 366 1048 L 650 1048 L 676 1022 L 1244 1022 L 1270 1048 L 1442 1048"
              strokeDasharray="96 980"
              opacity="0.78"
            />
          </g>
        )}

        {/* Circuit terminal nodes */}
        <g fill={circuitColor}>
          <circle className="bg-circuit-node" cx="48" cy="232" r="4" opacity="0.65" />
          <circle className="bg-circuit-node" cx="94" cy="525" r="3.5" opacity="0.6" />
          <circle className="bg-circuit-node" cx="266" cy="438" r="3.5" opacity="0.55" />
          <circle className="bg-circuit-node" cx="290" cy="862" r="4" opacity="0.6" />
          <circle className="bg-circuit-node" cx="1868" cy="242" r="4" opacity="0.65" />
          <circle className="bg-circuit-node" cx="1822" cy="568" r="3.5" opacity="0.6" />
          <circle className="bg-circuit-node" cx="1650" cy="533" r="3.5" opacity="0.55" />
          <circle className="bg-circuit-node" cx="1590" cy="878" r="4" opacity="0.6" />
          <circle className="bg-circuit-node" cx="452" cy="32" r="3.5" opacity="0.6" />
          <circle className="bg-circuit-node" cx="1468" cy="32" r="3.5" opacity="0.6" />
        </g>

        {/* Clean dark contrast halo behind central focal zone */}
        <ellipse cx="960" cy="540" rx="760" ry="355" fill="#03091F" opacity="0.46" />
      </svg>
    </div>
  );
}
