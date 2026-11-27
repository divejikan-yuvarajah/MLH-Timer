export const THEME_COLORS = {
  navy950: "#060B1A",
  navy800: "#10214E",
  cyan: "#00D4FF",
  blue: "#2563EB",
  red: "#F41F45",
  crimsonOnWhite: "#DC0D32",
  amberOnWhite: "#B45309",
  inkOnWhite: "#071436",
  yellow: "#FBBF24",
  white: "#FFFFFF",
  muted: "#8EA3C6",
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
