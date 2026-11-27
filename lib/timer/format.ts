import { EVENT_CONFIG } from "@/config/event";
import type { FormattedHMS } from "./types";

const STRICT_INT_REGEX = /^\d+$/;

export function msToDisplaySeconds(ms: number): number {
  if (!Number.isFinite(ms) || ms <= 0) {
    return 0;
  }
  return Math.ceil(ms / 1000);
}

export function pad2(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, "0");
}

export function formatHMS(ms: number): FormattedHMS {
  const totalSeconds = msToDisplaySeconds(ms);
  const hoursNum = Math.floor(totalSeconds / 3600);
  const minutesNum = Math.floor((totalSeconds % 3600) / 60);
  const secondsNum = totalSeconds % 60;

  const hours = pad2(hoursNum);
  const minutes = pad2(minutesNum);
  const seconds = pad2(secondsNum);

  return {
    hours,
    minutes,
    seconds,
    formatted: `${hours}:${minutes}:${seconds}`,
    totalSeconds,
  };
}

export function durationMsToParts(ms: number): {
  hours: string;
  minutes: string;
  seconds: string;
} {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return {
    hours: pad2(h),
    minutes: pad2(m),
    seconds: pad2(s),
  };
}

export interface DurationValidationResult {
  valid: boolean;
  durationMs: number;
  errors: {
    hours?: string;
    minutes?: string;
    seconds?: string;
    total?: string;
  };
  summary: string | null;
}

export function validateDurationInputs(
  hoursRaw: string,
  minutesRaw: string,
  secondsRaw: string
): DurationValidationResult {
  const errors: DurationValidationResult["errors"] = {};
  const hTrim = hoursRaw.trim();
  const mTrim = minutesRaw.trim();
  const sTrim = secondsRaw.trim();

  let h = 0;
  let m = 0;
  let s = 0;

  if (hTrim === "" || !STRICT_INT_REGEX.test(hTrim)) {
    errors.hours = `Hours must be a whole number (0–${EVENT_CONFIG.maxHours}).`;
  } else {
    h = Number.parseInt(hTrim, 10);
    if (!Number.isSafeInteger(h) || h < 0 || h > EVENT_CONFIG.maxHours) {
      errors.hours = `Hours must be between 0 and ${EVENT_CONFIG.maxHours}.`;
    }
  }

  if (mTrim === "" || !STRICT_INT_REGEX.test(mTrim)) {
    errors.minutes = "Minutes must be a whole number (0–59).";
  } else {
    m = Number.parseInt(mTrim, 10);
    if (!Number.isSafeInteger(m) || m < 0 || m > 59) {
      errors.minutes = "Minutes must be between 0 and 59.";
    }
  }

  if (sTrim === "" || !STRICT_INT_REGEX.test(sTrim)) {
    errors.seconds = "Seconds must be a whole number (0–59).";
  } else {
    s = Number.parseInt(sTrim, 10);
    if (!Number.isSafeInteger(s) || s < 0 || s > 59) {
      errors.seconds = "Seconds must be between 0 and 59.";
    }
  }

  const hasFieldError = Boolean(errors.hours || errors.minutes || errors.seconds);
  const durationMs = hasFieldError ? 0 : (h * 3600 + m * 60 + s) * 1000;

  if (!hasFieldError && durationMs <= 0) {
    errors.total = "Total duration must be greater than 00:00:00.";
  }

  const summary =
    errors.hours ?? errors.minutes ?? errors.seconds ?? errors.total ?? null;

  return {
    valid: !hasFieldError && durationMs > 0,
    durationMs,
    errors,
    summary,
  };
}

export interface PrestartValidationResult {
  valid: boolean;
  prestartMs: number;
  error: string | null;
}

export function validatePrestartInput(raw: string): PrestartValidationResult {
  const trimmed = raw.trim();
  if (trimmed === "" || !STRICT_INT_REGEX.test(trimmed)) {
    return {
      valid: false,
      prestartMs: 0,
      error: `Pre-start countdown must be a whole number (0–${EVENT_CONFIG.maxPrestartSeconds} seconds).`,
    };
  }
  const secs = Number.parseInt(trimmed, 10);
  if (
    !Number.isSafeInteger(secs) ||
    secs < 0 ||
    secs > EVENT_CONFIG.maxPrestartSeconds
  ) {
    return {
      valid: false,
      prestartMs: 0,
      error: `Pre-start countdown must be between 0 and ${EVENT_CONFIG.maxPrestartSeconds} seconds.`,
    };
  }
  return {
    valid: true,
    prestartMs: secs * 1000,
    error: null,
  };
}

export interface UrlValidationResult {
  valid: boolean;
  normalized: string;
  error: string | null;
}

export function validateSubmissionUrl(raw: string): UrlValidationResult {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return { valid: true, normalized: "", error: null };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        valid: false,
        normalized: trimmed,
        error: "Submission URL must start with http:// or https://.",
      };
    }
    return { valid: true, normalized: parsed.toString(), error: null };
  } catch {
    return {
      valid: false,
      normalized: trimmed,
      error: "Enter a valid http:// or https:// URL, or leave blank.",
    };
  }
}

export function calculateProgressPercent(
  remainingMs: number,
  effectiveDurationMs: number
): number {
  if (!Number.isFinite(effectiveDurationMs) || effectiveDurationMs <= 0) {
    return 0;
  }
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
    return 0;
  }
  const ratio = (remainingMs / effectiveDurationMs) * 100;
  return Math.max(0, Math.min(100, ratio));
}

export function formatLocalClockTime(epochMs: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date(epochMs));
  } catch {
    const d = new Date(epochMs);
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  }
}
