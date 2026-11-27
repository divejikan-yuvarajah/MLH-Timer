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
        { opacity: 1, duration: 0.18, ease: "power2.out" }
      )
        .fromTo(
          ".go-word",
          { scale: 0.72, opacity: 0, y: 12 },
          { scale: 1, opacity: 1, y: 0, duration: 0.34, ease: "expo.out" },
          0.04
        )
        .fromTo(
          ".go-sub",
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.28, ease: "power3.out" },
          0.16
        )
        .to(
          overlayRef.current,
          { opacity: 0, duration: 0.26, ease: "power2.in" },
          0.78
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
      className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#03091F]/80 px-6 text-center select-none"
    >
      <div className="go-word font-display text-[clamp(5.5rem,20vw,16rem)] leading-none font-black tracking-[0.06em] text-[#00C9EF]">
        GO!
      </div>
      <div className="go-sub mt-3 flex flex-col items-center gap-2">
        <div className="h-1 w-32 rounded-full bg-gradient-to-r from-[#FF1035] via-[#00C9EF] to-[#FFDF00]" />
        <p className="font-display m-0 text-[clamp(1.1rem,2.8vw,2.4rem)] font-bold tracking-[0.26em] uppercase text-white">
          LET THE HACKING BEGIN
        </p>
      </div>
    </div>
  );
}
