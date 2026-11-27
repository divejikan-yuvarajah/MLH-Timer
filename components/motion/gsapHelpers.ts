import gsap from "gsap";
import { MOTION_SPEC } from "@/config/theme";

export function animateCountdownDigit(
  element: HTMLElement | null,
  reducedMotion: boolean,
  isUrgent: boolean
): gsap.core.Tween | null {
  if (!element) return null;
  gsap.killTweensOf(element);

  if (reducedMotion) {
    return gsap.fromTo(
      element,
      { opacity: 0.4, scale: 1, y: 0 },
      { opacity: 1, scale: 1, y: 0, duration: 0.14, ease: "none" }
    );
  }

  return gsap.fromTo(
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
    }
  );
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
    { opacity: 0, y: 14 },
    {
      opacity: 1,
      y: 0,
      duration: MOTION_SPEC.screenTransition.duration,
      ease: MOTION_SPEC.screenTransition.ease,
      overwrite: "auto",
    }
  );
}
