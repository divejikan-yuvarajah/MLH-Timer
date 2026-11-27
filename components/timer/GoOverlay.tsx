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
          { scaleX: 0, opacity: 0 },
          { scaleX: 1, opacity: 1, duration: 0.32, ease: "expo.out", stagger: 0.04 },
          0.02
        )
        .fromTo(
          ".go-word",
          { scale: 0.64, opacity: 0, y: 18 },
          { scale: 1, opacity: 1, y: 0, duration: 0.36, ease: "expo.out" },
          0.04
        )
        .fromTo(
          ".go-sub",
          { opacity: 0, y: 12, letterSpacing: "0.42em" },
          { opacity: 1, y: 0, letterSpacing: "0.28em", duration: 0.32, ease: "power3.out" },
          0.14
        )
        .to(
          overlayRef.current,
          { opacity: 0, duration: 0.26, ease: "power2.in" },
          0.8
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
      className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#03091F]/86 px-6 text-center select-none"
      style={{
        background:
          "radial-gradient(ellipse 68% 58% at 50% 50%, rgba(0, 201, 239, 0.24) 0%, rgba(3, 9, 31, 0.92) 72%)",
      }}
    >
      <div className="mb-4 flex w-full max-w-2xl items-center gap-3">
        <span className="go-beam h-1.5 flex-1 origin-right rounded-full bg-[#FF1035]" />
        <span className="go-beam h-1.5 flex-1 origin-center rounded-full bg-[#00C9EF]" />
        <span className="go-beam h-1.5 flex-1 origin-left rounded-full bg-[#FFDF00]" />
      </div>

      <div
        className="go-word font-display text-[clamp(7rem,26vw,22rem)] leading-[0.88] font-black tracking-[0.06em] text-[#00C9EF]"
        style={{ textShadow: "0 0 60px rgba(0, 201, 239, 0.55)" }}
      >
        GO!
      </div>

      <div className="go-sub mt-4 flex flex-col items-center gap-3">
        <p className="font-display m-0 text-[clamp(1.25rem,3.2vw,2.75rem)] font-black tracking-[0.28em] uppercase text-white">
          LET THE HACKING BEGIN
        </p>
      </div>
    </div>
  );
}
