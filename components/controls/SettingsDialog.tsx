"use client";

import { useId, useState } from "react";
import { DURATION_PRESETS, EVENT_CONFIG } from "@/config/event";
import {
  durationMsToParts,
  validateDurationInputs,
  validatePrestartInput,
  validateSubmissionUrl,
} from "@/lib/timer/format";
import type { TimerPhase, TimerSettings } from "@/lib/timer/types";
import { NativeModal } from "./NativeModal";

interface SettingsDialogProps {
  open: boolean;
  phase: TimerPhase;
  settings: TimerSettings;
  onClose: () => void;
  onSaveDisplaySettings: (patch: Partial<TimerSettings>) => void;
  onRequestReplaceSession: (nextSettings: TimerSettings) => void;
}

interface SettingsFormProps {
  phase: TimerPhase;
  settings: TimerSettings;
  onClose: () => void;
  onSaveDisplaySettings: (patch: Partial<TimerSettings>) => void;
  onRequestReplaceSession: (nextSettings: TimerSettings) => void;
}

function SettingsDialogForm({
  phase,
  settings,
  onClose,
  onSaveDisplaySettings,
  onRequestReplaceSession,
}: SettingsFormProps) {
  const parts = durationMsToParts(settings.configuredDurationMs);
  const [hours, setHours] = useState(parts.hours);
  const [minutes, setMinutes] = useState(parts.minutes);
  const [seconds, setSeconds] = useState(parts.seconds);
  const [prestartSecs, setPrestartSecs] = useState(
    String(Math.round(settings.prestartDurationMs / 1000))
  );
  const [customTitle, setCustomTitle] = useState(settings.customTitle);
  const [submissionUrl, setSubmissionUrl] = useState(settings.submissionUrl);
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const idPrefix = useId();
  const isSessionActive = phase !== "idle";

  const handleSaveDisplayOnly = () => {
    const urlCheck = validateSubmissionUrl(submissionUrl);
    if (!urlCheck.valid) {
      setErrorMessage(urlCheck.error);
      return;
    }
    setErrorMessage(null);
    onSaveDisplaySettings({
      customTitle:
        customTitle.trim().slice(0, EVENT_CONFIG.maxCustomTitleLength) ||
        EVENT_CONFIG.defaultSessionTitle,
      soundEnabled,
      submissionUrl: urlCheck.normalized,
    });
    onClose();
  };

  const handleReplaceSession = (e: React.FormEvent) => {
    e.preventDefault();
    const durCheck = validateDurationInputs(hours, minutes, seconds);
    if (!durCheck.valid) {
      setErrorMessage(durCheck.summary);
      return;
    }
    const preCheck = validatePrestartInput(prestartSecs);
    if (!preCheck.valid) {
      setErrorMessage(preCheck.error);
      return;
    }
    const urlCheck = validateSubmissionUrl(submissionUrl);
    if (!urlCheck.valid) {
      setErrorMessage(urlCheck.error);
      return;
    }

    setErrorMessage(null);
    const next: TimerSettings = {
      ...settings,
      configuredDurationMs: durCheck.durationMs,
      prestartDurationMs: preCheck.prestartMs,
      customTitle:
        customTitle.trim().slice(0, EVENT_CONFIG.maxCustomTitleLength) ||
        EVENT_CONFIG.defaultSessionTitle,
      soundEnabled,
      submissionUrl: urlCheck.normalized,
    };

    onRequestReplaceSession(next);
  };

  return (
    <form onSubmit={handleReplaceSession} noValidate className="flex flex-col gap-5">
      {/* Live display settings (safe without interrupting clock) */}
      <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#03091F]/65 p-4">
        <p className="font-display m-0 text-xs font-bold tracking-[0.18em] uppercase text-[#00C9EF]">
          Live Display Settings (No Clock Reset)
        </p>

        <div className="flex flex-col gap-1">
          <label
            htmlFor={`${idPrefix}-title`}
            className="text-xs font-semibold uppercase tracking-wider text-[#8498B8]"
          >
            Session Title
          </label>
          <input
            id={`${idPrefix}-title`}
            type="text"
            maxLength={EVENT_CONFIG.maxCustomTitleLength}
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            className="min-h-[46px] rounded-lg border border-white/18 bg-[#051138] px-3 py-2 text-sm text-white focus:border-[#00C9EF]"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor={`${idPrefix}-url`}
            className="text-xs font-semibold uppercase tracking-wider text-[#8498B8]"
          >
            Submission QR URL (Optional)
          </label>
          <input
            id={`${idPrefix}-url`}
            type="url"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={submissionUrl}
            onChange={(e) => setSubmissionUrl(e.target.value)}
            placeholder="https://..."
            className="min-h-[46px] rounded-lg border border-white/18 bg-[#051138] px-3 py-2 text-sm text-white placeholder:text-[#8498B8]/55 focus:border-[#00C9EF]"
          />
        </div>

        <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-white">
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={(e) => setSoundEnabled(e.target.checked)}
            className="h-4 w-4 accent-[#00C9EF]"
          />
          <span>Enable Web Audio countdown &amp; completion cues</span>
        </label>

        {isSessionActive && (
          <button
            type="button"
            onClick={handleSaveDisplayOnly}
            className="min-h-[44px] self-start rounded-lg border border-[#00C9EF]/60 bg-[#00C9EF]/15 px-4 py-2 text-xs font-bold tracking-wider uppercase text-[#00C9EF] transition-colors hover:bg-[#00C9EF]/25"
          >
            Save Display Settings Only
          </button>
        )}
      </div>

      {/* Duration replacement section */}
      <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#03091F]/65 p-4">
        <p className="font-display m-0 text-xs font-bold tracking-[0.18em] uppercase text-[#FFDF00]">
          {isSessionActive
            ? "Replace Active Session Duration"
            : "Configure Duration"}
        </p>

        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col gap-1">
            <label
              htmlFor={`${idPrefix}-h`}
              className="text-xs font-semibold uppercase text-[#8498B8]"
            >
              Hours
            </label>
            <input
              id={`${idPrefix}-h`}
              type="text"
              inputMode="numeric"
              maxLength={2}
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="font-timer min-h-[46px] rounded-lg border border-white/20 bg-[#051138] px-3 text-center text-lg font-bold text-white"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor={`${idPrefix}-m`}
              className="text-xs font-semibold uppercase text-[#8498B8]"
            >
              Minutes
            </label>
            <input
              id={`${idPrefix}-m`}
              type="text"
              inputMode="numeric"
              maxLength={2}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="font-timer min-h-[46px] rounded-lg border border-white/20 bg-[#051138] px-3 text-center text-lg font-bold text-white"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor={`${idPrefix}-s`}
              className="text-xs font-semibold uppercase text-[#8498B8]"
            >
              Seconds
            </label>
            <input
              id={`${idPrefix}-s`}
              type="text"
              inputMode="numeric"
              maxLength={2}
              value={seconds}
              onChange={(e) => setSeconds(e.target.value)}
              className="font-timer min-h-[46px] rounded-lg border border-white/20 bg-[#051138] px-3 text-center text-lg font-bold text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {DURATION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                const p = durationMsToParts(preset.durationMs);
                setHours(p.hours);
                setMinutes(p.minutes);
                setSeconds(p.seconds);
              }}
              className="rounded-md border border-white/15 bg-[#051138] px-2.5 py-1.5 text-xs font-medium text-[#C5D5EE] hover:border-[#00C9EF]/60 hover:text-white"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor={`${idPrefix}-pre`}
            className="text-xs font-semibold uppercase tracking-wider text-[#8498B8]"
          >
            Launch Countdown (0–60 sec)
          </label>
          <input
            id={`${idPrefix}-pre`}
            type="text"
            inputMode="numeric"
            maxLength={2}
            value={prestartSecs}
            onChange={(e) => setPrestartSecs(e.target.value)}
            className="font-timer min-h-[46px] w-28 rounded-lg border border-white/20 bg-[#051138] px-3 text-center text-base font-bold text-white"
          />
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-[#FF1035]/70 bg-[#FF1035]/15 px-3.5 py-2.5 text-sm text-[#FFD3DA]"
        >
          {errorMessage}
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-2.5">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[46px] rounded-lg border border-white/20 bg-[#06164A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B226B]"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="min-h-[46px] rounded-lg bg-[#00C9EF] px-4 py-2 text-sm font-extrabold tracking-wide uppercase text-[#03091F] hover:brightness-110"
        >
          {isSessionActive ? "Replace & Start New" : "Apply Settings"}
        </button>
      </div>
    </form>
  );
}

export function SettingsDialog({
  open,
  phase,
  settings,
  onClose,
  onSaveDisplaySettings,
  onRequestReplaceSession,
}: SettingsDialogProps) {
  return (
    <NativeModal
      open={open}
      title="Session Settings"
      closedBy="closerequest"
      onClose={onClose}
    >
      {open ? (
        <SettingsDialogForm
          phase={phase}
          settings={settings}
          onClose={onClose}
          onSaveDisplaySettings={onSaveDisplaySettings}
          onRequestReplaceSession={onRequestReplaceSession}
        />
      ) : null}
    </NativeModal>
  );
}
