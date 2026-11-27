"use client";

import { useId, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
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
import {
  durationMsToParts,
  pad2,
  validateDurationInputs,
  validatePrestartInput,
  validateSubmissionUrl,
} from "@/lib/timer/format";
import type { TimerSettings } from "@/lib/timer/types";

gsap.registerPlugin(useGSAP);

interface SetupScreenProps {
  settings: TimerSettings;
  reducedMotion: boolean;
  fullscreenSupported: boolean;
  onUpdateSettings: (patch: Partial<TimerSettings>) => void;
  onChangeVolume: (volume: number) => void;
  onTestSound: () => void;
  onStart: (validatedSettings: TimerSettings) => void;
  onStartDemo: () => void;
  onOpenHelp: () => void;
}

export function SetupScreen({
  settings,
  reducedMotion,
  fullscreenSupported,
  onUpdateSettings,
  onChangeVolume,
  onTestSound,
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
  const volId = `${idPrefix}-volume`;
  const fsId = `${idPrefix}-fullscreen`;
  const errorSummaryId = `${idPrefix}-error`;

  // Staggered GSAP broadcast entrance for Setup console
  useGSAP(
    () => {
      if (reducedMotion) return;
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.fromTo(
        ".setup-header-anim",
        { y: -12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4 }
      )
        .fromTo(
          ".setup-panel-anim",
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.42 },
          0.08
        )
        .fromTo(
          ".setup-digit-box",
          { scale: 0.94, y: 10, opacity: 0 },
          {
            scale: 1,
            y: 0,
            opacity: 1,
            duration: 0.36,
            stagger: 0.06,
            ease: "expo.out",
            clearProps: "transform",
          },
          0.14
        )
        .fromTo(
          ".setup-footer-anim",
          { y: 8, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.34 },
          0.22
        );
    },
    { scope: stageRef, dependencies: [reducedMotion] }
  );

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

    if (!reducedMotion && stageRef.current) {
      gsap.fromTo(
        stageRef.current.querySelectorAll(".setup-digit-box"),
        { scale: 0.96 },
        {
          scale: 1,
          duration: 0.22,
          stagger: 0.03,
          ease: "power3.out",
          overwrite: "auto",
        }
      );
    }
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
      prestartRef.current?.focus();
      return;
    }

    if (!urlCheck.valid) {
      urlRef.current?.focus();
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
      soundVolume: settings.soundVolume,
      preferFullscreen: settings.preferFullscreen,
      submissionUrl: urlCheck.normalized,
    };
    onStart(validated);
  };

  const currentValidMs = durationCheck.valid ? durationCheck.durationMs : -1;
  const volumePercent = Math.round(settings.soundVolume * 100);

  return (
    <div
      ref={stageRef}
      className="flex flex-1 flex-col items-center justify-between gap-3 py-0.5 sm:gap-4"
    >
      {/* Top branding with official MLH, Google Gemini & SEUSL logos */}
      <header className="setup-header-anim w-full">
        <EventHeader headingLevel="h1" />
      </header>

      {/* Full-stage widescreen broadcast setup console */}
      <section
        aria-label="Timer configuration"
        className="setup-panel-anim w-full max-w-[min(92vw,84rem)]"
      >
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mlh-panel grid gap-5 rounded-2xl p-5 sm:p-6 lg:grid-cols-[1.35fr_1fr] lg:gap-7 lg:p-7"
        >
          {/* LEFT PRIMARY COLUMN: Massive Duration Stage + Presets + Primary Launch CTA */}
          <div className="flex flex-col justify-between gap-5">
            <fieldset className="m-0 border-0 p-0">
              <legend className="font-display mb-3 flex w-full items-center justify-between text-xs font-bold tracking-[0.22em] uppercase text-[#00C9EF] sm:text-sm">
                <span>Competition Duration</span>
                <span className="font-tech-mono text-[0.72rem] font-semibold text-[#8498B8]">
                  HH : MM : SS
                </span>
              </legend>

              <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-end gap-2 sm:gap-3">
                {/* Hours */}
                <div className="flex flex-col items-center gap-1.5">
                  <label
                    htmlFor={hoursId}
                    className="font-display text-[0.72rem] font-bold tracking-[0.22em] uppercase text-[#95AACE]"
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
                    className={`setup-digit-box font-timer min-h-[88px] w-full rounded-xl border-2 bg-white px-2 py-3 text-center text-[clamp(2.8rem,6vw,5.4rem)] leading-none font-black text-[#071436] shadow-lg transition-colors ${
                      showHoursError || showTotalError
                        ? "border-[#F41F45]"
                        : "border-white/90 hover:border-[#00D4FF] focus:border-[#00D4FF]"
                    }`}
                  />
                </div>

                <span
                  aria-hidden="true"
                  className="font-timer pb-4 text-[clamp(2rem,4vw,3.5rem)] font-black text-[#00D4FF]"
                >
                  :
                </span>

                {/* Minutes */}
                <div className="flex flex-col items-center gap-1.5">
                  <label
                    htmlFor={minutesId}
                    className="font-display text-[0.72rem] font-bold tracking-[0.22em] uppercase text-[#95AACE]"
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
                    className={`setup-digit-box font-timer min-h-[88px] w-full rounded-xl border-2 bg-white px-2 py-3 text-center text-[clamp(2.8rem,6vw,5.4rem)] leading-none font-black text-[#071436] shadow-lg transition-colors ${
                      showMinutesError || showTotalError
                        ? "border-[#F41F45]"
                        : "border-white/90 hover:border-[#00D4FF] focus:border-[#00D4FF]"
                    }`}
                  />
                </div>

                <span
                  aria-hidden="true"
                  className="font-timer pb-4 text-[clamp(2rem,4vw,3.5rem)] font-black text-[#00D4FF]"
                >
                  :
                </span>

                {/* Seconds */}
                <div className="flex flex-col items-center gap-1.5">
                  <label
                    htmlFor={secondsId}
                    className="font-display text-[0.72rem] font-bold tracking-[0.22em] uppercase text-[#95AACE]"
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
                    className={`setup-digit-box font-timer min-h-[88px] w-full rounded-xl border-2 bg-white px-2 py-3 text-center text-[clamp(2.8rem,6vw,5.4rem)] leading-none font-black text-[#071436] shadow-lg transition-colors ${
                      showSecondsError || showTotalError
                        ? "border-[#F41F45]"
                        : "border-white/90 hover:border-[#00D4FF] focus:border-[#00D4FF]"
                    }`}
                  />
                </div>
              </div>
            </fieldset>

            {/* Quick Presets */}
            <div>
              <p className="mb-2 text-[0.72rem] font-bold tracking-[0.2em] uppercase text-[#95AACE]">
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
                      className={`min-h-[44px] rounded-lg border px-2 py-2 text-xs font-bold tracking-wide transition-colors sm:text-sm ${
                        isSelected
                          ? "border-[#00C9EF] bg-[#00C9EF] text-[#03091F]"
                          : "border-[#8498B8]/25 bg-[#03091F]/80 text-[#C5D5EE] hover:border-[#00C9EF]/70 hover:text-white"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeErrorMessage && (
              <div
                id={errorSummaryId}
                role="alert"
                className="rounded-lg border border-[#FF1035]/75 bg-[#FF1035]/15 px-3.5 py-2.5 text-sm font-medium text-[#FFD3DA]"
              >
                {activeErrorMessage}
              </div>
            )}

            {/* Primary Launch & Demo Rehearsal Actions — flat solid broadcast styling */}
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="submit"
                disabled={isSubmitting}
                className="font-display inline-flex min-h-[56px] flex-1 items-center justify-center gap-2.5 rounded-xl bg-[#00C9EF] px-6 py-3 text-base font-black tracking-[0.18em] uppercase text-[#03091F] transition-colors hover:bg-[#33D6F5] active:scale-[0.99] disabled:opacity-60 sm:text-lg"
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>Start Countdown</span>
              </button>

              <button
                type="button"
                onClick={onStartDemo}
                className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-[#FFDF00]/75 bg-[#03091F]/80 px-5 py-3 text-sm font-extrabold tracking-wider uppercase text-[#FFDF00] transition-colors hover:bg-[#FFDF00] hover:text-[#03091F] active:scale-[0.99]"
              >
                <PlayCircle className="h-4.5 w-4.5" aria-hidden="true" />
                <span>30s Demo</span>
              </button>
            </div>
          </div>

          {/* RIGHT BROADCAST DECK: Audio Console + Session Options */}
          <div className="flex flex-col justify-between gap-4 border-t border-white/10 pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-7">
            {/* Audio Console */}
            <div className="rounded-xl border border-white/10 bg-[#03091F]/70 p-3.5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <label
                  htmlFor={soundId}
                  className="flex cursor-pointer items-center gap-2 text-xs font-bold tracking-[0.16em] uppercase text-white select-none"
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
                  <span>Broadcast Audio</span>
                </label>

                <button
                  type="button"
                  onClick={onTestSound}
                  className="min-h-[34px] rounded-md border border-[#00C9EF]/45 bg-[#00C9EF]/12 px-2.5 py-1 text-[0.7rem] font-bold tracking-wider uppercase text-[#00C9EF] transition-colors hover:bg-[#00C9EF]/25"
                >
                  Test Sound
                </button>
              </div>

              <div className="flex items-center gap-3">
                <label
                  htmlFor={volId}
                  className="text-[0.7rem] font-semibold tracking-wider uppercase text-[#8498B8]"
                >
                  Volume
                </label>
                <input
                  id={volId}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={settings.soundEnabled ? volumePercent : 0}
                  onChange={(e) =>
                    onChangeVolume(Number.parseInt(e.target.value, 10) / 100)
                  }
                  aria-label="Broadcast audio volume"
                  className="mlh-range h-2 flex-1"
                />
                <span className="font-tech-mono w-10 text-right text-xs font-bold text-white">
                  {settings.soundEnabled ? `${volumePercent}%` : "Mute"}
                </span>
              </div>
            </div>

            {/* Session Options (immediately visible on widescreen, zero extra clicks) */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div className="grid grid-cols-[1fr_6.5rem] gap-2.5">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor={titleId}
                    className="text-[0.7rem] font-bold tracking-[0.16em] uppercase text-[#95AACE]"
                  >
                    Session Title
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
                    className="min-h-[44px] rounded-lg border border-white/16 bg-[#03091F]/85 px-3 py-2 text-sm text-white placeholder:text-[#8498B8]/55 focus:border-[#00C9EF]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor={prestartId}
                    className="text-[0.7rem] font-bold tracking-[0.14em] uppercase text-[#95AACE]"
                  >
                    Launch (s)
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
                    className={`font-timer min-h-[44px] rounded-lg border bg-[#03091F]/85 px-2 py-2 text-center text-base font-bold text-white ${
                      showPrestartError
                        ? "border-[#FF1035]"
                        : "border-white/16 focus:border-[#00C9EF]"
                    }`}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor={urlId}
                  className="text-[0.7rem] font-bold tracking-[0.14em] uppercase text-[#95AACE]"
                >
                  Submission URL (Completion QR)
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
                  className={`min-h-[44px] rounded-lg border bg-[#03091F]/85 px-3 py-2 text-sm text-white placeholder:text-[#8498B8]/55 ${
                    showUrlError
                      ? "border-[#FF1035]"
                      : "border-white/16 focus:border-[#00C9EF]"
                  }`}
                />
              </div>
            </div>

            {fullscreenSupported && (
              <label
                htmlFor={fsId}
                className="flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-lg border border-white/10 bg-[#03091F]/60 px-3 py-1.5 text-xs font-semibold tracking-wider uppercase text-white/90 select-none hover:border-[#00C9EF]/45"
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
                <Maximize2 className="h-3.5 w-3.5 text-[#00C9EF]" aria-hidden="true" />
                <span>Auto-Enter Fullscreen on Start</span>
              </label>
            )}
          </div>
        </form>
      </section>

      {/* Bottom slogan + shortcut guide trigger (safely inset from corner ribbons at 1280x720+) */}
      <footer className="setup-footer-anim flex w-full max-w-[min(86vw,80rem)] flex-wrap items-center justify-center gap-x-8 gap-y-2 px-6 pb-0.5 sm:px-14">
        <EventSlogan size="md" />
        <button
          type="button"
          onClick={onOpenHelp}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#8498B8]/25 bg-[#06164A]/85 px-3 py-1.5 text-xs font-semibold text-[#C5D5EE] transition-colors hover:border-[#00C9EF] hover:text-white"
        >
          <HelpCircle className="h-3.5 w-3.5 text-[#00C9EF]" aria-hidden="true" />
          <span>Shortcuts &amp; Guide (?)</span>
        </button>
      </footer>
    </div>
  );
}
