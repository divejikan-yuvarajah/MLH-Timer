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

  const circuitColor = isCritical
    ? "#FF1035"
    : isWarn5
      ? "#FF1035"
      : isWarning
        ? "#FFDF00"
        : "#00C9EF";

  useGSAP(
    () => {
      if (reducedMotion) {
        ambientTimelineRef.current?.kill();
        ambientTimelineRef.current = null;
        return;
      }

      const tl = gsap.timeline({
        repeat: -1,
        yoyo: true,
        defaults: { ease: MOTION_SPEC.ambientCycle.ease },
      });

      tl.to(
        ".bg-circuit-pulse",
        {
          opacity: 0.72,
          duration: MOTION_SPEC.ambientCycle.duration * 0.45,
          stagger: { each: 1.4, from: "random" },
        },
        0
      )
        .to(
          ".bg-ambient-plane",
          {
            opacity: 0.85,
            duration: MOTION_SPEC.ambientCycle.duration * 0.5,
          },
          0
        )
        .to(
          ".bg-circuit-node",
          {
            scale: 1.35,
            opacity: 0.95,
            transformOrigin: "center center",
            duration: 3.6,
            stagger: 0.65,
          },
          0.5
        );

      ambientTimelineRef.current = tl;

      return () => {
        tl.kill();
        ambientTimelineRef.current = null;
      };
    },
    { scope: containerRef, dependencies: [reducedMotion] }
  );

  // Pause ambient motion when tab is hidden or timer is paused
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
        background:
          "radial-gradient(ellipse 90% 78% at 50% 48%, #06164A 0%, #040E30 48%, #03091F 100%)",
      }}
    >
      {/* Layered architectural geometric SVG reproducing MLH Hack Day 2026 poster visual language */}
      <svg
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="planeNavy" x1="0" y1="0" x2="1920" y2="1080" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06164A" stopOpacity="0.88" />
            <stop offset="50%" stopColor="#040D2D" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#06164A" stopOpacity="0.85" />
          </linearGradient>

          <linearGradient id="cyanRibbonUL" x1="0" y1="0" x2="460" y2="320" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00C9EF" />
            <stop offset="100%" stopColor="#0066FF" />
          </linearGradient>

          <linearGradient id="blueRibbonLR" x1="1420" y1="780" x2="1920" y2="1080" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0066FF" />
            <stop offset="100%" stopColor="#00C9EF" />
          </linearGradient>

          <linearGradient id="redCornerUR" x1="1540" y1="0" x2="1920" y2="280" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF1035" />
            <stop offset="100%" stopColor="#B80828" />
          </linearGradient>

          <linearGradient id="yellowCornerLL" x1="0" y1="810" x2="360" y2="1080" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFDF00" />
            <stop offset="100%" stopColor="#D6A900" />
          </linearGradient>

          <pattern id="techDots" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.35" fill="#00C9EF" fillOpacity="0.22" />
          </pattern>

          <pattern id="redDiagLines" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="16" stroke="#FF1035" strokeWidth="1.4" strokeOpacity="0.4" />
          </pattern>
        </defs>

        {/* Deep angled navy planes for dimensional broadcast stage depth */}
        <polygon
          className="bg-ambient-plane"
          points="0,0 740,0 440,1080 0,1080"
          fill="url(#planeNavy)"
          opacity="0.55"
        />
        <polygon
          className="bg-ambient-plane"
          points="1260,0 1920,0 1920,1080 1500,1080"
          fill="url(#planeNavy)"
          opacity="0.52"
        />

        {/* Sparse technical dot matrices anchored strictly to outer margins */}
        <rect x="44" y="340" width="144" height="240" fill="url(#techDots)" opacity="0.65" />
        <rect x="1732" y="420" width="144" height="240" fill="url(#techDots)" opacity="0.65" />

        {/* UPPER-LEFT: Angular cyan & blue layered corner ribbons */}
        <g>
          <polygon points="0,0 440,0 325,115 0,115" fill="#06164A" />
          <polygon points="0,0 375,0 288,88 0,88" fill="url(#cyanRibbonUL)" opacity="0.92" />
          <polygon points="0,88 235,88 188,136 0,136" fill="#0066FF" opacity="0.82" />
          <polygon points="0,136 122,136 92,166 0,166" fill="#00C9EF" opacity="0.55" />
          <polyline
            points="395,0 296,99 205,99"
            stroke="#00C9EF"
            strokeWidth="2.5"
            opacity="0.85"
          />
          <polyline
            points="0,192 140,192 195,137"
            stroke="#0066FF"
            strokeWidth="2"
            opacity="0.7"
          />
        </g>

        {/* TOP-RIGHT: Red angular accent + fine diagonal linework */}
        <g>
          <polygon points="1540,0 1920,0 1920,235 1740,55" fill="url(#redDiagLines)" opacity="0.85" />
          <polygon points="1640,0 1920,0 1920,190 1755,25" fill="url(#redCornerUR)" opacity="0.94" />
          <polygon points="1755,0 1920,0 1920,98 1822,0" fill="#FF1035" />
          <polyline
            points="1585,0 1745,160 1920,160"
            stroke="#FF1035"
            strokeWidth="2.5"
            opacity="0.75"
          />
          <line
            x1="1510"
            y1="0"
            x2="1715"
            y2="205"
            stroke="#FF1035"
            strokeWidth="1.5"
            strokeDasharray="8 8"
            opacity="0.5"
          />
        </g>

        {/* LOWER-LEFT: Golden yellow angular corner accent */}
        <g>
          <polygon points="0,855 155,1010 155,1080 0,1080" fill="url(#yellowCornerLL)" opacity="0.95" />
          <polygon points="0,938 142,1080 0,1080" fill="#FFDF00" />
          <polyline
            points="0,818 184,1002 320,1002"
            stroke="#FFDF00"
            strokeWidth="2.5"
            opacity="0.82"
          />
          <polyline
            points="0,782 140,922 140,965"
            stroke="#00C9EF"
            strokeWidth="1.5"
            opacity="0.5"
          />
        </g>

        {/* LOWER-RIGHT: Angular blue & cyan corner ribbons */}
        <g>
          <polygon points="1560,1080 1920,1080 1920,865 1685,1080" fill="#06164A" />
          <polygon points="1615,1080 1920,1080 1920,912 1732,1080" fill="url(#blueRibbonLR)" opacity="0.9" />
          <polygon points="1720,1080 1920,1080 1920,968 1808,1080" fill="#00C9EF" opacity="0.85" />
          <polyline
            points="1465,1080 1675,870 1920,870"
            stroke="#00C9EF"
            strokeWidth="2.5"
            opacity="0.78"
          />
          <polyline
            points="1540,1080 1715,905 1860,905"
            stroke="#0066FF"
            strokeWidth="2"
            opacity="0.65"
          />
        </g>

        {/* PERIMETER CIRCUIT PATHS (keeps central 75-85% completely clean for maximum digit legibility) */}
        <g
          className="transition-colors duration-700"
          stroke={circuitColor}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Left margin circuit traces */}
          <path
            className="bg-circuit-pulse"
            d="M 52 245 L 52 385 L 92 425 L 92 615 L 56 651 L 56 755"
            opacity="0.34"
          />
          <path
            className="bg-circuit-pulse"
            d="M 118 210 L 118 310 L 154 346 L 154 445"
            opacity="0.22"
          />
          <path
            className="bg-circuit-pulse"
            d="M 122 720 L 122 805 L 166 849 L 250 849"
            opacity="0.26"
          />

          {/* Right margin circuit traces */}
          <path
            className="bg-circuit-pulse"
            d="M 1864 255 L 1864 410 L 1824 450 L 1824 670 L 1864 710 L 1864 815"
            opacity="0.34"
          />
          <path
            className="bg-circuit-pulse"
            d="M 1798 295 L 1798 372 L 1762 408 L 1762 505"
            opacity="0.22"
          />
          <path
            className="bg-circuit-pulse"
            d="M 1785 735 L 1785 815 L 1730 870"
            opacity="0.26"
          />

          {/* Subtle top & bottom framing rail lines */}
          <path
            className="bg-circuit-pulse"
            d="M 465 36 L 680 36 L 704 60 L 1216 60 L 1240 36 L 1465 36"
            opacity="0.26"
          />
          <path
            className="bg-circuit-pulse"
            d="M 380 1042 L 660 1042 L 684 1018 L 1236 1018 L 1260 1042 L 1445 1042"
            opacity="0.26"
          />
        </g>

        {/* Circuit terminal nodes */}
        <g fill={circuitColor}>
          <circle className="bg-circuit-node" cx="52" cy="245" r="4" opacity="0.55" />
          <circle className="bg-circuit-node" cx="92" cy="520" r="3.5" opacity="0.5" />
          <circle className="bg-circuit-node" cx="154" cy="445" r="3.5" opacity="0.45" />
          <circle className="bg-circuit-node" cx="250" cy="849" r="4" opacity="0.5" />
          <circle className="bg-circuit-node" cx="1864" cy="255" r="4" opacity="0.55" />
          <circle className="bg-circuit-node" cx="1824" cy="560" r="3.5" opacity="0.5" />
          <circle className="bg-circuit-node" cx="1762" cy="505" r="3.5" opacity="0.45" />
          <circle className="bg-circuit-node" cx="465" cy="36" r="3.5" opacity="0.5" />
          <circle className="bg-circuit-node" cx="1465" cy="36" r="3.5" opacity="0.5" />
        </g>

        {/* Clean dark radial vignette behind the central timer zone to guarantee 15:1+ contrast */}
        <ellipse
          cx="960"
          cy="540"
          rx="720"
          ry="340"
          fill="#03091F"
          opacity="0.52"
        />
      </svg>
    </div>
  );
}
