import { WARNING_THRESHOLDS_MS } from "@/config/event";
import type { TimerPhase, WarningLevel } from "./types";

interface ThresholdDefinition {
  level: Exclude<WarningLevel, "normal" | "finished">;
  thresholdMs: number;
  headline: string;
  detail: string;
  hasBanner: boolean;
}

/** Ordered from most urgent to least urgent. */
export const ORDERED_THRESHOLDS: readonly ThresholdDefinition[] = [
  {
    level: "final10",
    thresholdMs: WARNING_THRESHOLDS_MS.final10,
    headline: "FINAL COUNTDOWN",
    detail: "Submit your projects now!",
    hasBanner: false, // Final 10 seconds has its own full-screen view
  },
  {
    level: "critical60",
    thresholdMs: WARNING_THRESHOLDS_MS.critical60,
    headline: "1 MINUTE REMAINING",
    detail: "Finalise commits and prepare submission.",
    hasBanner: true,
  },
  {
    level: "warn5",
    thresholdMs: WARNING_THRESHOLDS_MS.warn5,
    headline: "5 MINUTES REMAINING",
    detail: "Wrap up coding and verify your demo.",
    hasBanner: true,
  },
  {
    level: "warn10",
    thresholdMs: WARNING_THRESHOLDS_MS.warn10,
    headline: "10 MINUTES REMAINING",
    detail: "Prepare your submission links and presentation.",
    hasBanner: true,
  },
  {
    level: "warn30",
    thresholdMs: WARNING_THRESHOLDS_MS.warn30,
    headline: "30 MINUTES REMAINING",
    detail: "Begin testing, documenting and packaging your project.",
    hasBanner: true,
  },
] as const;

export function getWarningLevel(
  remainingMs: number,
  phase: TimerPhase
): WarningLevel {
  if (phase === "finished" || remainingMs <= 0) {
    return "finished";
  }
  if (phase === "idle" || phase === "prestart") {
    return "normal";
  }
  for (const def of ORDERED_THRESHOLDS) {
    if (remainingMs <= def.thresholdMs) {
      return def.level;
    }
  }
  return "normal";
}

/**
 * When a session starts below one or more thresholds (e.g. a 5-minute preset),
 * mark those already-passed thresholds as announced so stale banners aren't dumped.
 */
export function getInitialAnnouncedThresholds(
  initialDurationMs: number
): WarningLevel[] {
  const alreadyPassed: WarningLevel[] = [];
  for (const def of ORDERED_THRESHOLDS) {
    if (initialDurationMs <= def.thresholdMs) {
      alreadyPassed.push(def.level);
    }
  }
  return alreadyPassed;
}

export interface ThresholdEvaluationResult {
  nextAnnounced: WarningLevel[];
  triggered: ThresholdDefinition | null;
}

/**
 * Evaluates newly crossed thresholds at `remainingMs`.
 * If multiple thresholds were crossed (e.g. returning from background sleep),
 * marks all crossed thresholds as announced and returns ONLY the most urgent one.
 */
export function evaluateThresholdCrossing(
  announced: readonly WarningLevel[],
  remainingMs: number
): ThresholdEvaluationResult {
  if (remainingMs <= 0) {
    return { nextAnnounced: [...announced], triggered: null };
  }

  const announcedSet = new Set<WarningLevel>(announced);
  let mostUrgentNew: ThresholdDefinition | null = null;
  let changed = false;

  // ORDERED_THRESHOLDS is sorted most urgent -> least urgent
  for (const def of ORDERED_THRESHOLDS) {
    if (remainingMs <= def.thresholdMs && !announcedSet.has(def.level)) {
      announcedSet.add(def.level);
      changed = true;
      if (mostUrgentNew === null && def.hasBanner) {
        mostUrgentNew = def;
      }
    }
  }

  return {
    nextAnnounced: changed ? Array.from(announcedSet) : [...announced],
    triggered: mostUrgentNew,
  };
}

/**
 * When the organiser adds time, re-arm any threshold strictly below the new
 * remaining time so it will announce cleanly if crossed again later.
 */
export function rearmThresholdsAfterAdjustment(
  announced: readonly WarningLevel[],
  newRemainingMs: number
): WarningLevel[] {
  const defByLevel = new Map(ORDERED_THRESHOLDS.map((d) => [d.level, d.thresholdMs]));
  const result = new Set<WarningLevel>();

  for (const level of announced) {
    const threshold = defByLevel.get(level as Exclude<WarningLevel, "normal" | "finished">);
    if (threshold !== undefined && newRemainingMs <= threshold) {
      result.add(level);
    }
  }

  // Also ensure any thresholds already below or equal to newRemainingMs after subtraction
  // don't fire stale announcements on the very next tick unless crossed smoothly.
  // Actually: if organiser subtracted time into warn5, we want warn5 visual immediately
  // and optionally its announcement on tick or silent? Section 9:
  // "After a jump or return from background, show only the most relevant current warning, not a queue of stale messages. Time adjustments may re-arm future thresholds when appropriate."
  return Array.from(result);
}

export function getWarningStatusText(
  level: WarningLevel,
  phase: TimerPhase,
  customTitle: string,
  defaultTitle: string
): string {
  if (phase === "paused") return "TIMER PAUSED";
  if (phase === "finished") return "HACKING HAS ENDED";
  if (phase === "prestart") return "GET READY";
  if (phase === "idle") return "READY TO LAUNCH";

  switch (level) {
    case "final10":
      return "FINAL COUNTDOWN — SUBMIT YOUR PROJECTS";
    case "critical60":
      return "FINAL MINUTE — PREPARE SUBMISSION";
    case "warn5":
      return "5 MINUTES REMAINING — WRAP UP";
    case "warn10":
      return "10 MINUTES REMAINING";
    case "warn30":
      return "30 MINUTES REMAINING";
    default:
      return customTitle.trim() || defaultTitle;
  }
}
