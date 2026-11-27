import gsap from "gsap";
import { MOTION_SPEC } from "@/config/theme";

/**
 * Controlled broadcast countdown numeral reveal + exit.
 * Animates compositor-only properties (transform, opacity) and kills stale tweens
 * immediately so rapid ticks, pauses, or resets never queue obsolete motion.
 */
export function animateCountdownDigit(
  element: HTMLElement | null,
  reducedMotion: boolean,
  isUrgent: boolean
): gsap.core.Timeline | gsap.core.Tween | null {
  if (!element) return null;
  gsap.killTweensOf(element);

  if (reducedMotion) {
    return gsap.fromTo(
      element,
      { opacity: 0.45, scale: 1, y: 0 },
      { opacity: 1, scale: 1, y: 0, duration: 0.14, ease: "none" }
    );
  }

  const tl = gsap.timeline();

  tl.fromTo(
    element,
    {
      scale: isUrgent ? 0.78 : 0.84,
      opacity: 0,
      y: isUrgent ? 14 : 10,
    },
    {
      scale: 1,
      opacity: 1,
      y: 0,
      duration: MOTION_SPEC.digitEntry.duration,
      ease: MOTION_SPEC.digitEntry.ease,
      overwrite: "auto",
    },
    0
  ).to(
    element,
    {
      scale: isUrgent ? 1.04 : 1.02,
      opacity: 0.2,
      duration: MOTION_SPEC.digitExit.duration,
      ease: MOTION_SPEC.digitExit.ease,
    },
    0.78
  );

  return tl;
}

export function animateScreenEnter(
  element: HTMLElement | null,
  reducedMotion: boolean
): gsap.core.Tween | null {
  if (!element) return null;
  gsap.killTweensOf(element);

  if (reducedMotion) {
    return gsap.fromTo(
      element,
      { opacity: 0 },
      { opacity: 1, duration: 0.15, ease: "none" }
    );
  }

  return gsap.fromTo(
    element,
    { opacity: 0.85, y: 8 },
    {
      opacity: 1,
      y: 0,
      duration: 0.24,
      ease: MOTION_SPEC.screenTransition.ease,
      overwrite: "auto",
    }
  );
}
