import gsap from "gsap";
import { MOTION_SPEC } from "@/config/theme";

/**
 * Synchronized broadcast countdown numeral + ring shockwave choreography.
 * Animates compositor-only properties (transform, opacity) and kills stale tweens
 * immediately so rapid ticks, pauses, or resets never queue obsolete motion.
 */
export function animateCountdownBeat(
  digitEl: HTMLElement | null,
  shockwaveEl: SVGElement | null,
  ticksEl: SVGGElement | null,
  reducedMotion: boolean,
  isUrgent: boolean
): gsap.core.Timeline | gsap.core.Tween | null {
  if (!digitEl) return null;
  gsap.killTweensOf(digitEl);
  if (shockwaveEl) gsap.killTweensOf(shockwaveEl);
  if (ticksEl) gsap.killTweensOf(ticksEl);

  if (reducedMotion) {
    return gsap.fromTo(
      digitEl,
      { opacity: 0.45, scale: 1, y: 0 },
      { opacity: 1, scale: 1, y: 0, duration: 0.14, ease: "none" }
    );
  }

  const tl = gsap.timeline();

  // Primary giant numeral slam-in + controlled pre-tick exit
  tl.fromTo(
    digitEl,
    {
      scale: isUrgent ? 0.66 : 0.78,
      opacity: 0,
      y: isUrgent ? 20 : 12,
    },
    {
      scale: 1,
      opacity: 1,
      y: 0,
      duration: isUrgent ? 0.26 : MOTION_SPEC.digitEntry.duration,
      ease: MOTION_SPEC.digitEntry.ease,
      overwrite: "auto",
    },
    0
  ).to(
    digitEl,
    {
      scale: isUrgent ? 1.06 : 1.025,
      opacity: 0.16,
      duration: MOTION_SPEC.digitExit.duration,
      ease: MOTION_SPEC.digitExit.ease,
    },
    0.78
  );

  // Concentric vector shockwave ring synchronized to every beat
  if (shockwaveEl) {
    tl.fromTo(
      shockwaveEl,
      {
        scale: 0.94,
        opacity: isUrgent ? 0.85 : 0.5,
        transformOrigin: "240px 240px",
      },
      {
        scale: isUrgent ? 1.15 : 1.08,
        opacity: 0,
        duration: isUrgent ? 0.55 : 0.48,
        ease: "power2.out",
      },
      0
    );
  }

  // Subtle snap on the 4 Swiss chronometer cardinal ticks during urgent 3-2-1 beats
  if (ticksEl && isUrgent) {
    tl.fromTo(
      ticksEl,
      { scale: 1.05, transformOrigin: "240px 240px" },
      { scale: 1, duration: 0.28, ease: "power2.out" },
      0
    );
  }

  return tl;
}

/** Crisp mechanical micro-settle for a single changed HH / MM / SS group */
export function animateDigitTick(
  element: HTMLElement | null,
  reducedMotion: boolean
): gsap.core.Tween | null {
  if (!element) return null;
  gsap.killTweensOf(element);

  if (reducedMotion) return null;

  return gsap.fromTo(
    element,
    { y: -5, opacity: 0.76 },
    { y: 0, opacity: 1, duration: 0.18, ease: "power2.out", overwrite: "auto" }
  );
}
