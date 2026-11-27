export const THEME_COLORS = {
  navy950: "#03091F",
  navy800: "#06164A",
  cyan: "#00C9EF",
  blue: "#0066FF",
  red: "#FF1035",
  yellow: "#FFDF00",
  white: "#FFFFFF",
  muted: "#8498B8",
} as const;

export const MOTION_SPEC = {
  screenTransition: { duration: 0.42, ease: "power3.inOut" },
  digitEntry: { duration: 0.32, ease: "expo.out" },
  digitExit: { duration: 0.18, ease: "power2.in" },
  goOverlay: { duration: 1.0, ease: "power3.out" },
  warningBanner: { duration: 0.3, ease: "power2.out" },
  pauseTransition: { duration: 0.25, ease: "power2.out" },
  completionReveal: { duration: 0.85, ease: "power3.out" },
  ambientCycle: { duration: 14, ease: "sine.inOut" },
} as const;
