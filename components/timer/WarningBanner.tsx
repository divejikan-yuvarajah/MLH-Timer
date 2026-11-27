"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { AlertTriangle, Clock, X } from "lucide-react";
import { MOTION_SPEC } from "@/config/theme";
import type { ActiveAnnouncement } from "@/lib/timer/types";

gsap.registerPlugin(useGSAP);

interface WarningBannerProps {
  announcement: ActiveAnnouncement | null;
  reducedMotion: boolean;
  onDismiss: () => void;
}

export function WarningBanner({
  announcement,
  reducedMotion,
  onDismiss,
}: WarningBannerProps) {
  const bannerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!announcement || !bannerRef.current) return;
      if (reducedMotion) {
        gsap.fromTo(
          bannerRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.15, ease: "none" }
        );
        return;
      }

      gsap.fromTo(
        bannerRef.current,
        { opacity: 0, y: -16, scale: 0.98 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: MOTION_SPEC.warningBanner.duration,
          ease: MOTION_SPEC.warningBanner.ease,
          overwrite: "auto",
        }
      );
    },
    { dependencies: [announcement?.id, reducedMotion] }
  );

  if (!announcement) return null;

  const isRed =
    announcement.level === "warn5" ||
    announcement.level === "critical60" ||
    announcement.level === "final10";

  const accentBorder = isRed
    ? "border-[#FF1035]/75 bg-[#1B0714]/95"
    : "border-[#FFDF00]/70 bg-[#1B1907]/95";
  const accentText = isRed ? "text-[#FF1035]" : "text-[#FFDF00]";

  return (
    <div
      ref={bannerRef}
      className={`mx-auto flex max-w-2xl items-center gap-3.5 rounded-lg border px-4 py-2.5 shadow-xl ${accentBorder}`}
    >
      <span className={`shrink-0 ${accentText}`} aria-hidden="true">
        {isRed ? <AlertTriangle className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
      </span>
      <div className="min-w-0 flex-1 text-left">
        <p className={`font-display m-0 text-sm font-bold tracking-[0.14em] uppercase sm:text-base ${accentText}`}>
          {announcement.headline}
        </p>
        <p className="m-0 text-xs text-white/90 sm:text-sm">
          {announcement.detail}
        </p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss announcement"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white/70 transition-colors hover:bg-white/10 hover:text-white"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
