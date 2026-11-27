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
  { x: -310, y: -150, color: "#FF1035", size: 10 },
  { x: 320, y: -160, color: "#00C9EF", size: 9 },
  { x: -240, y: 140, color: "#FFDF00", size: 9 },
  { x: 260, y: 130, color: "#0066FF", size: 10 },
  { x: -420, y: -25, color: "#00C9EF", size: 7 },
  { x: 420, y: -20, color: "#FFDF00", size: 7 },
  { x: -140, y: -210, color: "#FFDF00", size: 8 },
  { x: 150, y: -205, color: "#FF1035", size: 8 },
  { x: -370, y: 90, color: "#FF1035", size: 7 },
  { x: 370, y: 85, color: "#00C9EF", size: 7 },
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
        { scaleX: 1, opacity: 1, duration: 0.55, stagger: 0.07 }
      )
        .fromTo(
          ".finish-headline",
          { opacity: 0, y: 26, scale: 0.9 },
          { opacity: 1, y: 0, scale: 1, duration: 0.65, ease: "expo.out" },
          0.1
        )
        .fromTo(
          ".finish-reveal",
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 },
          0.28
        );

      // Restrained one-time geometric burst (never loops or obscures copy)
      gsap.fromTo(
        ".finish-particle",
        { x: 0, y: 0, scale: 0, opacity: 0 },
        {
          x: (i: number) => ACCENT_PARTICLES[i]?.x ?? 0,
          y: (i: number) => ACCENT_PARTICLES[i]?.y ?? 0,
          keyframes: [
            { opacity: 0.95, scale: 1.2, duration: 0.48 },
            { opacity: 0, scale: 0.4, duration: 0.85 },
          ],
          duration: 1.33,
          ease: "power3.out",
          stagger: 0.025,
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
      className="relative flex flex-1 flex-col items-center justify-between gap-2 py-0.5 text-center"
    >
      {/* Top official branding */}
      <header className="w-full">
        <EventHeader compact isDemo={isDemo} headingLevel="p" />
      </header>

      {/* Center commanding completion stage */}
      <div className="relative flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-3.5 px-2">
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

        {/* Tricolor broadcast laser bar */}
        <div
          aria-hidden="true"
          className="flex w-full max-w-xl items-center justify-center gap-2.5"
        >
          <span className="finish-bar h-1.5 flex-1 origin-right rounded-full bg-[#FF1035]" />
          <span className="finish-bar h-1.5 flex-1 origin-center rounded-full bg-[#00C9EF]" />
          <span className="finish-bar h-1.5 flex-1 origin-left rounded-full bg-[#FFDF00]" />
        </div>

        <h1
          className="finish-headline font-display m-0 text-[clamp(3.75rem,12vw,11rem)] leading-[0.92] font-black tracking-[0.06em] uppercase text-[#FF1035]"
          style={{ textShadow: "0 0 54px rgba(255, 16, 53, 0.45)" }}
        >
          TIME&apos;S UP!
        </h1>

        <p className="finish-reveal font-display m-0 text-[clamp(1.35rem,3.2vw,2.75rem)] font-black tracking-[0.22em] uppercase text-white">
          HACKING HAS ENDED
        </p>

        <p className="finish-reveal m-0 max-w-2xl text-[clamp(0.95rem,1.65vw,1.35rem)] font-medium text-[#C5D5EE]">
          Stop development and submit your project.
        </p>

        {/* Zeroed crisp-white scoreboard clock + optional QR side-by-side on desktop */}
        <div className="finish-reveal mt-1 flex flex-wrap items-center justify-center gap-5">
          <div className="mlh-digit-chamber font-timer rounded-2xl border-2 border-[#F41F45]/75 px-8 py-3 text-[clamp(2.25rem,5vw,4.25rem)] font-black tracking-[0.06em] text-[#DC0D32]">
            00:00:00
          </div>

          {submissionUrl.trim() !== "" && <SubmissionQr url={submissionUrl} />}
        </div>

        <p className="finish-reveal font-display mt-1 text-[clamp(1.05rem,2.1vw,1.75rem)] font-extrabold tracking-[0.24em] uppercase text-[#FFDF00]">
          THANK YOU, INNOVATORS!
        </p>

        <div className="finish-reveal mt-1">
          <button
            type="button"
            onClick={onNewSession}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#00C9EF]/60 bg-[#06164A]/92 px-6 py-2.5 text-sm font-extrabold tracking-[0.14em] uppercase text-white shadow-lg transition-all hover:border-[#00C9EF] hover:bg-[#00C9EF]/18 active:scale-[0.98]"
          >
            <RotateCcw className="h-4 w-4 text-[#00C9EF]" aria-hidden="true" />
            <span>Start New Session</span>
          </button>
        </div>
      </div>

      {/* Footer slogan */}
      <footer className="pb-0.5">
        <EventSlogan size="md" />
      </footer>
    </div>
  );
}
