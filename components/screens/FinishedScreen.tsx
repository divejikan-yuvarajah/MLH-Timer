"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { RotateCcw } from "lucide-react";
import { EventHeader } from "@/components/branding/EventHeader";
import { EventSlogan } from "@/components/branding/EventSlogan";
import { SubmissionQr } from "@/components/timer/SubmissionQr";
import { MOTION_SPEC } from "@/config/theme";

gsap.registerPlugin(useGSAP);

interface FinishedScreenProps {
  isDemo: boolean;
  submissionUrl: string;
  reducedMotion: boolean;
  onNewSession: () => void;
}

const ACCENT_PARTICLES = [
  { x: -240, y: -120, color: "#FF1035", size: 8 },
  { x: 250, y: -130, color: "#00C9EF", size: 7 },
  { x: -190, y: 110, color: "#FFDF00", size: 7 },
  { x: 210, y: 100, color: "#0066FF", size: 8 },
  { x: -320, y: -20, color: "#00C9EF", size: 6 },
  { x: 320, y: -15, color: "#FFDF00", size: 6 },
  { x: -110, y: -170, color: "#FFDF00", size: 6 },
  { x: 120, y: -165, color: "#FF1035", size: 6 },
] as const;

export function FinishedScreen({
  isDemo,
  submissionUrl,
  reducedMotion,
  onNewSession,
}: FinishedScreenProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (reducedMotion) {
        gsap.fromTo(
          ".finish-reveal",
          { opacity: 0 },
          { opacity: 1, duration: 0.2, stagger: 0.04, ease: "none" }
        );
        return;
      }

      const tl = gsap.timeline({
        defaults: { ease: MOTION_SPEC.completionReveal.ease },
      });

      tl.fromTo(
        ".finish-bar",
        { scaleX: 0, opacity: 0 },
        { scaleX: 1, opacity: 1, duration: 0.55, stagger: 0.08 }
      )
        .fromTo(
          ".finish-headline",
          { opacity: 0, y: 24, scale: 0.94 },
          { opacity: 1, y: 0, scale: 1, duration: 0.65 },
          0.12
        )
        .fromTo(
          ".finish-reveal",
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.5, stagger: 0.09 },
          0.32
        );

      // Restrained one-time particle burst (never loops or obscures content)
      gsap.fromTo(
        ".finish-particle",
        { x: 0, y: 0, scale: 0, opacity: 0 },
        {
          x: (i: number) => ACCENT_PARTICLES[i]?.x ?? 0,
          y: (i: number) => ACCENT_PARTICLES[i]?.y ?? 0,
          scale: 1,
          opacity: 0,
          keyframes: [
            { opacity: 0.95, scale: 1.15, duration: 0.45 },
            { opacity: 0, scale: 0.5, duration: 0.75 },
          ],
          duration: 1.2,
          ease: "power3.out",
          stagger: 0.03,
        }
      );

      return () => {
        tl.kill();
      };
    },
    { scope: containerRef, dependencies: [reducedMotion] }
  );

  return (
    <div
      ref={containerRef}
      className="relative flex flex-1 flex-col items-center justify-between gap-3 py-1 text-center"
    >
      {/* Top branding */}
      <header className="w-full">
        <EventHeader compact isDemo={isDemo} headingLevel="p" />
      </header>

      {/* Main completion focal zone */}
      <div className="relative flex w-full max-w-4xl flex-col items-center justify-center gap-4 px-2">
        {/* One-time restrained particles */}
        {!reducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -z-10"
          >
            {ACCENT_PARTICLES.map((p, idx) => (
              <span
                key={idx}
                className="finish-particle absolute block rotate-45 rounded-[2px]"
                style={{
                  width: p.size,
                  height: p.size,
                  backgroundColor: p.color,
                  opacity: 0,
                }}
              />
            ))}
          </div>
        )}

        {/* Tricolor broadcast accent rule */}
        <div
          aria-hidden="true"
          className="flex w-full max-w-md items-center justify-center gap-2"
        >
          <span className="finish-bar h-1.5 flex-1 origin-center rounded-full bg-[#FF1035]" />
          <span className="finish-bar h-1.5 flex-1 origin-center rounded-full bg-[#00C9EF]" />
          <span className="finish-bar h-1.5 flex-1 origin-center rounded-full bg-[#FFDF00]" />
        </div>

        <h1 className="finish-headline font-display m-0 text-[clamp(3.25rem,10.5vw,9.5rem)] leading-[0.95] font-black tracking-[0.06em] uppercase text-[#FF1035]">
          TIME&apos;S UP!
        </h1>

        <p className="finish-reveal font-display m-0 text-[clamp(1.25rem,3vw,2.6rem)] font-extrabold tracking-[0.2em] uppercase text-white">
          HACKING HAS ENDED
        </p>

        <p className="finish-reveal m-0 max-w-2xl text-[clamp(0.95rem,1.6vw,1.35rem)] font-medium text-[#C5D5EE]">
          Stop development and submit your project.
        </p>

        {/* Zeroed competition clock */}
        <div className="finish-reveal font-timer rounded-xl border border-[#FF1035]/45 bg-[#06164A]/70 px-6 py-2 text-[clamp(2rem,4.6vw,3.75rem)] font-bold tracking-[0.06em] text-white">
          00:00:00
        </div>

        {/* Optional locally generated submission QR code (only when URL configured) */}
        {submissionUrl.trim() !== "" && (
          <div className="finish-reveal mt-1">
            <SubmissionQr url={submissionUrl} />
          </div>
        )}

        <p className="finish-reveal font-display mt-1 text-[clamp(1rem,2vw,1.65rem)] font-bold tracking-[0.22em] uppercase text-[#FFDF00]">
          THANK YOU, INNOVATORS!
        </p>

        <div className="finish-reveal mt-1">
          <button
            type="button"
            onClick={onNewSession}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#00C9EF]/55 bg-[#06164A]/90 px-5 py-2.5 text-sm font-bold tracking-[0.14em] uppercase text-white transition-colors hover:border-[#00C9EF] hover:bg-[#00C9EF]/15"
          >
            <RotateCcw className="h-4 w-4 text-[#00C9EF]" aria-hidden="true" />
            <span>Start New Session</span>
          </button>
        </div>
      </div>

      {/* Footer slogan */}
      <footer className="pb-1">
        <EventSlogan size="md" />
      </footer>
    </div>
  );
}
