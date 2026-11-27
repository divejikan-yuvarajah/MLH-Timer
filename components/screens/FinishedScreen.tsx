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
          { opacity: 1, duration: 0.18, stagger: 0.04, ease: "none" }
        );
        return;
      }

      const tl = gsap.timeline({
        defaults: { ease: MOTION_SPEC.completionReveal.ease },
      });

      tl.fromTo(
        ".finish-bar",
        { scaleX: 0 },
        { scaleX: 1, duration: 0.45, stagger: 0.06 }
      )
        .fromTo(
          ".finish-headline",
          { opacity: 0, y: 20, scale: 0.94 },
          { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "expo.out" },
          0.1
        )
        .fromTo(
          ".finish-reveal",
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.42, stagger: 0.07 },
          0.26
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
      <header className="w-full">
        <EventHeader compact isDemo={isDemo} headingLevel="p" />
      </header>

      <div className="flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-4 px-2">
        {/* Crisp tricolor architectural divider — no confetti or neon glow */}
        <div
          aria-hidden="true"
          className="flex w-full max-w-xl items-center justify-center gap-2"
        >
          <span className="finish-bar h-1.5 flex-1 origin-right bg-[#FF1035]" />
          <span className="finish-bar h-1.5 flex-1 origin-center bg-[#00C9EF]" />
          <span className="finish-bar h-1.5 flex-1 origin-left bg-[#FFDF00]" />
        </div>

        <h1 className="finish-headline font-display m-0 text-[clamp(3.75rem,12vw,11rem)] leading-[0.9] font-black tracking-[0.06em] uppercase text-[#FF1035]">
          TIME&apos;S UP!
        </h1>

        <p className="finish-reveal font-display m-0 text-[clamp(1.35rem,3.2vw,2.75rem)] font-black tracking-[0.22em] uppercase text-white">
          HACKING HAS ENDED
        </p>

        <p className="finish-reveal m-0 max-w-2xl text-[clamp(0.95rem,1.6vw,1.3rem)] font-medium text-[#C5D5EE]">
          Stop development and submit your project.
        </p>

        {/* Pure white scoreboard zero readout + optional local QR code */}
        <div className="finish-reveal mt-1 flex flex-wrap items-center justify-center gap-5">
          <div className="mlh-digit-chamber font-timer relative overflow-hidden rounded-2xl px-9 py-3 text-[clamp(2.8rem,6.5vw,5.5rem)] font-black tracking-[0.05em] text-[#D60B2C]">
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[4px] bg-[#FF1035]"
            />
            00:00:00
          </div>

          {submissionUrl.trim() !== "" && <SubmissionQr url={submissionUrl} />}
        </div>

        <p className="finish-reveal font-display mt-1 text-[clamp(1.05rem,2vw,1.7rem)] font-extrabold tracking-[0.24em] uppercase text-[#FFDF00]">
          THANK YOU, INNOVATORS!
        </p>

        <div className="finish-reveal mt-1">
          <button
            type="button"
            onClick={onNewSession}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[#00C9EF] bg-[#06164A] px-6 py-2.5 text-sm font-extrabold tracking-[0.14em] uppercase text-white transition-colors hover:bg-[#00C9EF] hover:text-[#03091F]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Start New Session</span>
          </button>
        </div>
      </div>

      <footer className="pb-14 sm:pb-16">
        <EventSlogan size="md" />
      </footer>
    </div>
  );
}
