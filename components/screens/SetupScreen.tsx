"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Maximize2,
  Play,
  PlayCircle,
  Volume2,
  VolumeX,
} from "lucide-react";
import { DURATION_PRESETS, EVENT_CONFIG } from "@/config/event";
import { EventHeader } from "@/components/branding/EventHeader";
import { EventSlogan } from "@/components/branding/EventSlogan";
import { animateScreenEnter } from "@/components/motion/gsapHelpers";
import {
  durationMsToParts,
  pad2,
  validateDurationInputs,
  validatePrestartInput,
  validateSubmissionUrl,
} from "@/lib/timer/format";
import type { TimerSettings } from "@/lib/timer/types";

interface SetupScreenProps {
  settings: TimerSettings;
  reducedMotion: boolean;
  fullscreenSupported: boolean;
  onUpdateSettings: (patch: Partial<TimerSettings>) => void;
  onStart: (validatedSettings: TimerSettings) => void;
  onStartDemo: () => void;
  onOpenHelp: () => void;
}

export function SetupScreen({
  settings,
  reducedMotion,
  fullscreenSupported,
  onUpdateSettings,
  onStart,
  onStartDemo,
  onOpenHelp,
}: SetupScreenProps) {
  const initialParts = durationMsToParts(settings.configuredDurationMs);
  const [hours, setHours] = useState(initialParts.hours);
  const [minutes, setMinutes] = useState(initialParts.minutes);
  const [seconds, setSeconds] = useState(initialParts.seconds);
  const [prestartSecs, setPrestartSecs] = useState(
    String(Math.round(settings.prestartDurationMs / 1000))
  );
  const [customTitle, setCustomTitle] = useState(settings.customTitle);
  const [submissionUrl, setSubmissionUrl] = useState(settings.submissionUrl);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [touched, setTouched] = useState({
    hours: false,
    minutes: false,
    seconds: false,
    prestart: false,
    url: false,
  });
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const hoursRef = useRef<HTMLInputElement>(null);
  const minutesRef = useRef<HTMLInputElement>(null);
  const secondsRef = useRef<HTMLInputElement>(null);
  const prestartRef = useRef<HTMLInputElement>(null);
  const urlRef = useRef<HTMLInputElement>(null);

  const idPrefix = useId();
  const hoursId = `${idPrefix}-hours`;
  const minutesId = `${idPrefix}-minutes`;
  const secondsId = `${idPrefix}-seconds`;
  const prestartId = `${idPrefix}-prestart`;
  const titleId = `${idPrefix}-title`;
  const urlId = `${idPrefix}-url`;
  const soundId = `${idPrefix}-sound`;
  const fsId = `${idPrefix}-fullscreen`;
  const errorSummaryId = `${idPrefix}-error`;

  useEffect(() => {
    const tween = animateScreenEnter(stageRef.current, reducedMotion);
    return () => {
      tween?.kill();
    };
  }, [reducedMotion]);

  const durationCheck = validateDurationInputs(hours, minutes, seconds);
  const prestartCheck = validatePrestartInput(prestartSecs);
  const urlCheck = validateSubmissionUrl(submissionUrl);

  const showHoursError =
    Boolean(durationCheck.errors.hours) && (touched.hours || submitAttempted);
  const showMinutesError =
    Boolean(durationCheck.errors.minutes) && (touched.minutes || submitAttempted);
  const showSecondsError =
    Boolean(durationCheck.errors.seconds) && (touched.seconds || submitAttempted);
  const showTotalError =
    Boolean(durationCheck.errors.total) &&
    ((touched.hours && touched.minutes && touched.seconds) || submitAttempted);
  const showPrestartError =
    Boolean(prestartCheck.error) && (touched.prestart || submitAttempted);
  const showUrlError =
    Boolean(urlCheck.error) && (touched.url || submitAttempted);

  const activeErrorMessage =
    (showHoursError ? durationCheck.errors.hours : null) ??
    (showMinutesError ? durationCheck.errors.minutes : null) ??
    (showSecondsError ? durationCheck.errors.seconds : null) ??
    (showTotalError ? durationCheck.errors.total : null) ??
    (showPrestartError ? prestartCheck.error : null) ??
    (showUrlError ? urlCheck.error : null);

  const applyPreset = (durationMs: number) => {
    const parts = durationMsToParts(durationMs);
    setHours(parts.hours);
    setMinutes(parts.minutes);
    setSeconds(parts.seconds);
    setSubmitAttempted(false);
    onUpdateSettings({ configuredDurationMs: durationMs });
  };

  const handleDurationBlur = (field: "hours" | "minutes" | "seconds") => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    if (field === "hours" && /^\d+$/.test(hours.trim())) {
      const n = Number.parseInt(hours.trim(), 10);
      if (n >= 0 && n <= EVENT_CONFIG.maxHours) setHours(pad2(n));
    }
    if (field === "minutes" && /^\d+$/.test(minutes.trim())) {
      const n = Number.parseInt(minutes.trim(), 10);
      if (n >= 0 && n <= 59) setMinutes(pad2(n));
    }
    if (field === "seconds" && /^\d+$/.test(seconds.trim())) {
      const n = Number.parseInt(seconds.trim(), 10);
      if (n >= 0 && n <= 59) setSeconds(pad2(n));
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitAttempted(true);

    if (!durationCheck.valid) {
      if (durationCheck.errors.hours) {
        hoursRef.current?.focus();
      } else if (durationCheck.errors.minutes) {
        minutesRef.current?.focus();
      } else if (durationCheck.errors.seconds) {
        secondsRef.current?.focus();
      } else {
        hoursRef.current?.focus();
      }
      return;
    }

    if (!prestartCheck.valid) {
      setShowAdvanced(true);
      requestAnimationFrame(() => prestartRef.current?.focus());
      return;
    }

    if (!urlCheck.valid) {
      setShowAdvanced(true);
      requestAnimationFrame(() => urlRef.current?.focus());
      return;
    }

    setIsSubmitting(true);
    const validated: TimerSettings = {
      configuredDurationMs: durationCheck.durationMs,
      prestartDurationMs: prestartCheck.prestartMs,
      customTitle:
        customTitle.trim().slice(0, EVENT_CONFIG.maxCustomTitleLength) ||
        EVENT_CONFIG.defaultSessionTitle,
      soundEnabled: settings.soundEnabled,
      preferFullscreen: settings.preferFullscreen,
      submissionUrl: urlCheck.normalized,
    };
    onStart(validated);
  };

  const currentValidMs = durationCheck.valid ? durationCheck.durationMs : -1;

  return (
    <div
      ref={stageRef}
      className="flex flex-1 flex-col items-center justify-between gap-4 py-1 sm:gap-5"
    >
      {/* Top branding header */}
      <header className="w-full pt-1">
        <EventHeader headingLevel="h1" />
      </header>

      {/* Main configuration panel */}
      <section
        aria-label="Timer configuration"
        className="mlh-panel w-full max-w-[44rem] rounded-2xl p-5 sm:p-7"
      >
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          {/* Duration fields */}
          <fieldset className="m-0 border-0 p-0">
            <legend className="font-display mb-3 w-full text-center text-xs font-bold tracking-[0.22em] uppercase text-[#00C9EF] sm:text-sm">
              Competition Duration
            </legend>

            <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-end gap-2 sm:gap-3">
              {/* Hours */}
              <div className="flex flex-col items-center gap-1.5">
                <label
                  htmlFor={hoursId}
                  className="font-display text-[0.7rem] font-bold tracking-[0.2em] uppercase text-[#8498B8]"
                >
                  Hours
                </label>
                <input
                  ref={hoursRef}
                  id={hoursId}
                  name="hours"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={2}
                  enterKeyHint="next"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  onBlur={() => handleDurationBlur("hours")}
                  aria-invalid={showHoursError || showTotalError || undefined}
                  aria-describedby={activeErrorMessage ? errorSummaryId : undefined}
                  className={`font-timer min-h-[56px] w-full rounded-xl border bg-[#03091F]/90 px-2 py-2.5 text-center text-[clamp(2rem,4.5vw,3.25rem)] font-bold text-white transition-colors ${
                    showHoursError || showTotalError
                      ? "border-[#FF1035]"
                      : "border-[#00C9EF]/35 hover:border-[#00C9EF]/70 focus:border-[#00C9EF]"
                  }`}
                />
              </div>

              <span
                aria-hidden="true"
                className="font-timer pb-2.5 text-[clamp(1.75rem,3.6vw,2.75rem)] font-bold text-[#00C9EF]"
              >
                :
              </span>

              {/* Minutes */}
              <div className="flex flex-col items-center gap-1.5">
                <label
                  htmlFor={minutesId}
                  className="font-display text-[0.7rem] font-bold tracking-[0.2em] uppercase text-[#8498B8]"
                >
                  Minutes
                </label>
                <input
                  ref={minutesRef}
                  id={minutesId}
                  name="minutes"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={2}
                  enterKeyHint="next"
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  onBlur={() => handleDurationBlur("minutes")}
                  aria-invalid={showMinutesError || showTotalError || undefined}
                  aria-describedby={activeErrorMessage ? errorSummaryId : undefined}
                  className={`font-timer min-h-[56px] w-full rounded-xl border bg-[#03091F]/90 px-2 py-2.5 text-center text-[clamp(2rem,4.5vw,3.25rem)] font-bold text-white transition-colors ${
                    showMinutesError || showTotalError
                      ? "border-[#FF1035]"
                      : "border-[#00C9EF]/35 hover:border-[#00C9EF]/70 focus:border-[#00C9EF]"
                  }`}
                />
              </div>

              <span
                aria-hidden="true"
                className="font-timer pb-2.5 text-[clamp(1.75rem,3.6vw,2.75rem)] font-bold text-[#00C9EF]"
              >
                :
              </span>

              {/* Seconds */}
              <div className="flex flex-col items-center gap-1.5">
                <label
                  htmlFor={secondsId}
                  className="font-display text-[0.7rem] font-bold tracking-[0.2em] uppercase text-[#8498B8]"
                >
                  Seconds
                </label>
                <input
                  ref={secondsRef}
                  id={secondsId}
                  name="seconds"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={2}
                  enterKeyHint="go"
                  value={seconds}
                  onChange={(e) => setSeconds(e.target.value)}
                  onBlur={() => handleDurationBlur("seconds")}
                  aria-invalid={showSecondsError || showTotalError || undefined}
                  aria-describedby={activeErrorMessage ? errorSummaryId : undefined}
                  className={`font-timer min-h-[56px] w-full rounded-xl border bg-[#03091F]/90 px-2 py-2.5 text-center text-[clamp(2rem,4.5vw,3.25rem)] font-bold text-white transition-colors ${
                    showSecondsError || showTotalError
                      ? "border-[#FF1035]"
                      : "border-[#00C9EF]/35 hover:border-[#00C9EF]/70 focus:border-[#00C9EF]"
                  }`}
                />
              </div>
            </div>
          </fieldset>

          {/* Presets */}
          <div>
            <p className="mb-2 text-center text-[0.72rem] font-semibold tracking-[0.18em] uppercase text-[#8498B8]">
              Quick Presets
            </p>
            <div className="grid grid-cols-4 gap-2">
              {DURATION_PRESETS.map((preset) => {
                const isSelected = currentValidMs === preset.durationMs;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.durationMs)}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] rounded-lg border px-2 py-2 text-xs font-semibold tracking-wide transition-colors sm:text-sm ${
                      isSelected
                        ? "border-[#00C9EF] bg-[#00C9EF]/18 text-white"
                        : "border-white/12 bg-[#03091F]/70 text-[#B8C7E0] hover:border-[#00C9EF]/50 hover:text-white"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inline validation error */}
          {activeErrorMessage && (
            <div
              id={errorSummaryId}
              role="alert"
              className="rounded-lg border border-[#FF1035]/70 bg-[#FF1035]/15 px-3.5 py-2.5 text-sm font-medium text-[#FFD3DA]"
            >
              {activeErrorMessage}
            </div>
          )}

          {/* Quick Preferences Row + Expandable Event Options */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-white/10 py-3">
            <div className="flex flex-wrap items-center gap-4">
              <label
                htmlFor={soundId}
                className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm text-white/90 select-none"
              >
                <input
                  id={soundId}
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) =>
                    onUpdateSettings({ soundEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#00C9EF]"
                />
                {settings.soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-[#00C9EF]" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[#8498B8]" aria-hidden="true" />
                )}
                <span>Sound Cues</span>
              </label>

              {fullscreenSupported && (
                <label
                  htmlFor={fsId}
                  className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm text-white/90 select-none"
                >
                  <input
                    id={fsId}
                    type="checkbox"
                    checked={settings.preferFullscreen}
                    onChange={(e) =>
                      onUpdateSettings({ preferFullscreen: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#00C9EF]"
                  />
                  <Maximize2 className="h-4 w-4 text-[#00C9EF]" aria-hidden="true" />
                  <span>Auto Fullscreen</span>
                </label>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              aria-expanded={showAdvanced}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#03091F]/65 px-3 py-1.5 text-xs font-semibold tracking-wider uppercase text-[#B8C7E0] transition-colors hover:border-[#00C9EF]/50 hover:text-white"
            >
              <span>Session Options</span>
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Expandable Session Options: Pre-start seconds, Custom Title, Submission QR URL */}
          {showAdvanced && (
            <div className="grid gap-3.5 rounded-xl border border-white/10 bg-[#03091F]/65 p-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor={titleId}
                  className="text-xs font-semibold tracking-wider uppercase text-[#8498B8]"
                >
                  Custom Session Title
                </label>
                <input
                  id={titleId}
                  name="customTitle"
                  type="text"
                  maxLength={EVENT_CONFIG.maxCustomTitleLength}
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  onBlur={() =>
                    onUpdateSettings({
                      customTitle:
                        customTitle.trim() || EVENT_CONFIG.defaultSessionTitle,
                    })
                  }
                  placeholder="HACKING IN PROGRESS"
                  className="min-h-[48px] rounded-lg border border-white/18 bg-[#051138] px-3 py-2 text-sm text-white placeholder:text-[#8498B8]/60 focus:border-[#00C9EF]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor={prestartId}
                  className="text-xs font-semibold tracking-wider uppercase text-[#8498B8]"
                >
                  Launch Countdown (0–60 sec)
                </label>
                <input
                  ref={prestartRef}
                  id={prestartId}
                  name="prestartSeconds"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={2}
                  value={prestartSecs}
                  onChange={(e) => setPrestartSecs(e.target.value)}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, prestart: true }));
                    const res = validatePrestartInput(prestartSecs);
                    if (res.valid) {
                      onUpdateSettings({ prestartDurationMs: res.prestartMs });
                    }
                  }}
                  aria-invalid={showPrestartError || undefined}
                  className={`font-timer min-h-[48px] rounded-lg border bg-[#051138] px-3 py-2 text-sm text-white ${
                    showPrestartError
                      ? "border-[#FF1035]"
                      : "border-white/18 focus:border-[#00C9EF]"
                  }`}
                />
              </div>

              <div className="flex flex-col gap-1 sm:col-span-2">
                <label
                  htmlFor={urlId}
                  className="text-xs font-semibold tracking-wider uppercase text-[#8498B8]"
                >
                  Optional Project Submission URL (shows QR code on completion)
                </label>
                <input
                  ref={urlRef}
                  id={urlId}
                  name="submissionUrl"
                  type="url"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={submissionUrl}
                  onChange={(e) => setSubmissionUrl(e.target.value)}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, url: true }));
                    const res = validateSubmissionUrl(submissionUrl);
                    if (res.valid) {
                      onUpdateSettings({ submissionUrl: res.normalized });
                    }
                  }}
                  placeholder="https://mlh-hackday-seusl.devpost.com"
                  aria-invalid={showUrlError || undefined}
                  className={`min-h-[48px] rounded-lg border bg-[#051138] px-3 py-2 text-sm text-white placeholder:text-[#8498B8]/55 ${
                    showUrlError
                      ? "border-[#FF1035]"
                      : "border-white/18 focus:border-[#00C9EF]"
                  }`}
                />
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="submit"
              disabled={isSubmitting}
              className="font-display inline-flex min-h-[54px] flex-1 items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#0066FF] to-[#00C9EF] px-6 py-3 text-base font-extrabold tracking-[0.16em] uppercase text-[#03091F] shadow-lg transition-transform hover:brightness-110 active:scale-[0.99] disabled:opacity-60 sm:text-lg"
            >
              <Play className="h-5 w-5 fill-current" aria-hidden="true" />
              <span>Start Countdown</span>
            </button>

            <button
              type="button"
              onClick={onStartDemo}
              className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl border border-[#FFDF00]/50 bg-[#FFDF00]/10 px-4 py-3 text-sm font-bold tracking-wider uppercase text-[#FFDF00] transition-colors hover:bg-[#FFDF00]/20"
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              <span>30s Demo</span>
            </button>
          </div>
        </form>
      </section>

      {/* Bottom slogan + shortcut guide trigger */}
      <footer className="flex w-full flex-col items-center gap-2 pb-1">
        <EventSlogan size="md" />
        <button
          type="button"
          onClick={onOpenHelp}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-[#8498B8] transition-colors hover:bg-white/5 hover:text-white"
        >
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Keyboard Shortcuts &amp; Organiser Guide</span>
        </button>
      </footer>
    </div>
  );
}
