"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

interface GoOverlayProps {
  visible: boolean;
  reducedMotion: boolean;
}

export function GoOverlay({ visible, reducedMotion }: GoOverlayProps) {
  const overlayRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!visible || !overlayRef.current) return;

      if (reducedMotion) {
        gsap.fromTo(
          overlayRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.16, ease: "none" }
        );
        return;
      }

      const tl = gsap.timeline();
      tl.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.14, ease: "power2.out" }
      )
        .fromTo(
          ".go-beam",
          { scaleX: 0 },
          { scaleX: 1, duration: 0.3, ease: "expo.out", stagger: 0.04 },
          0.02
        )
        .fromTo(
          ".go-word",
          { scale: 0.72, opacity: 0, y: 14 },
          { scale: 1, opacity: 1, y: 0, duration: 0.32, ease: "expo.out" },
          0.04
        )
        .fromTo(
          ".go-sub",
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.28, ease: "power3.out" },
          0.14
        )
        .to(
          overlayRef.current,
          { opacity: 0, duration: 0.24, ease: "power2.in" },
          0.82
        );

      return () => {
        tl.kill();
      };
    },
    { scope: overlayRef, dependencies: [visible, reducedMotion] }
  );

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#03091F]/92 px-6 text-center select-none"
    >
      <div className="mb-5 flex w-full max-w-xl items-center gap-2.5">
        <span className="go-beam h-1.5 flex-1 origin-right bg-[#FF1035]" />
        <span className="go-beam h-1.5 flex-1 origin-center bg-[#00C9EF]" />
        <span className="go-beam h-1.5 flex-1 origin-left bg-[#FFDF00]" />
      </div>

      <div className="go-word font-display text-[clamp(7rem,26vw,22rem)] leading-[0.86] font-black tracking-[0.06em] text-[#00C9EF]">
        GO!
      </div>

      <p className="go-sub font-display mt-4 m-0 text-[clamp(1.25rem,3vw,2.6rem)] font-black tracking-[0.26em] uppercase text-white">
        LET THE HACKING BEGIN
      </p>
    </div>
  );
}
