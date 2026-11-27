import gsap from "gsap";
import { MOTION_SPEC } from "@/config/theme";

export function animateCountdownDigit(
  element: HTMLElement | null,
  reducedMotion: boolean,
  isUrgent: boolean,
  haloElement?: HTMLElement | null
): gsap.core.Timeline | gsap.core.Tween | null {
  if (!element) return null;
  gsap.killTweensOf(element);
  if (haloElement) gsap.killTweensOf(haloElement);

  if (reducedMotion) {
    return gsap.fromTo(
      element,
      { opacity: 0.45, scale: 1, y: 0 },
      { opacity: 1, scale: 1, y: 0, duration: 0.14, ease: "none" }
    );
  }

  const tl = gsap.timeline();

  // Crisp broadcast slam-in + subtle controlled exit before the next second tick
  tl.fromTo(
    element,
    {
      scale: isUrgent ? 0.72 : 0.82,
      opacity: 0,
      y: isUrgent ? 18 : 12,
    },
    {
      scale: 1,
      opacity: 1,
      y: 0,
      duration: isUrgent ? 0.28 : MOTION_SPEC.digitEntry.duration,
      ease: MOTION_SPEC.digitEntry.ease,
      overwrite: "auto",
    },
    0
  ).to(
    element,
    {
      scale: isUrgent ? 1.06 : 1.03,
      opacity: 0.18,
      duration: 0.2,
      ease: MOTION_SPEC.digitExit.ease,
    },
    0.76
  );

  if (haloElement) {
    tl.fromTo(
      haloElement,
      { scale: 0.65, opacity: 0 },
      {
        scale: isUrgent ? 1.18 : 1.04,
        opacity: isUrgent ? 0.65 : 0.38,
        duration: 0.36,
        ease: "power2.out",
      },
      0
    ).to(
      haloElement,
      { scale: 1.28, opacity: 0.08, duration: 0.54, ease: "power2.in" },
      0.38
    );
  }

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
    { opacity: 0, y: 12, scale: 0.99 },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: MOTION_SPEC.screenTransition.duration,
      ease: MOTION_SPEC.screenTransition.ease,
      overwrite: "auto",
    }
  );
}
