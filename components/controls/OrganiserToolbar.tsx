"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import {
  HelpCircle,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { TIME_ADJUSTMENTS } from "@/config/event";
import type { TimerPhase } from "@/lib/timer/types";

interface OrganiserToolbarProps {
  visible: boolean;
  phase: TimerPhase;
  canAdjustTime: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  isSecondaryTab: boolean;
  onReveal: () => void;
  onTogglePauseResume: () => void;
  onAdjustTime: (deltaMs: number) => void;
  onRequestReset: () => void;
  onOpenSettings: () => void;
  onToggleSound: () => void;
  onChangeVolume: (volume: number) => void;
  onToggleFullscreen: () => void;
  onOpenHelp: () => void;
  onFocusChange: (focused: boolean) => void;
}

export function OrganiserToolbar({
  visible,
  phase,
  canAdjustTime,
  soundEnabled,
  soundVolume,
  isFullscreen,
  fullscreenSupported,
  isSecondaryTab,
  onReveal,
  onTogglePauseResume,
  onAdjustTime,
  onRequestReset,
  onOpenSettings,
  onToggleSound,
  onChangeVolume,
  onToggleFullscreen,
  onOpenHelp,
  onFocusChange,
}: OrganiserToolbarProps) {
  const isPaused = phase === "paused";
  const isFinished = phase === "finished";
  const canPauseResume =
    phase === "prestart" || phase === "running" || phase === "paused";
  const volumePercent = Math.round(soundVolume * 100);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    gsap.killTweensOf(el);
    gsap.to(el, {
      y: visible ? 0 : 20,
      opacity: visible ? 1 : 0,
      duration: 0.26,
      ease: visible ? "power3.out" : "power2.in",
      overwrite: "auto",
    });
  }, [visible]);

  return (
    <>
      {/* Subtle touch/reveal affordance when toolbar auto-hides */}
      {!visible && (
        <button
          type="button"
          onClick={onReveal}
          aria-label="Show organiser controls"
          className="fixed right-4 bottom-4 z-40 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#00C9EF]/40 bg-[#051138]/88 px-3.5 py-2 text-xs font-bold tracking-wider uppercase text-[#C5D5EE] shadow-lg transition-all hover:border-[#00C9EF] hover:text-white active:scale-95"
        >
          <SlidersHorizontal className="h-4 w-4 text-[#00C9EF]" aria-hidden="true" />
          <span className="hidden sm:inline">Controls</span>
        </button>
      )}

      {/* Discreet broadcast organiser control bar animated via GSAP */}
      <nav
        ref={navRef}
        aria-label="Organiser controls"
        onFocusCapture={() => onFocusChange(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            onFocusChange(false);
          }
        }}
        className={`fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 ${
          visible ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        <div className="mlh-panel flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl px-2.5 py-2 sm:gap-2 sm:px-3.5">
          {/* Pause / Resume (no aria-pressed because label toggles between Pause and Resume) */}
          {canPauseResume && (
            <button
              type="button"
              disabled={isSecondaryTab}
              onClick={onTogglePauseResume}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold tracking-wider uppercase transition-all active:scale-[0.97] disabled:opacity-45 sm:text-sm ${
                isPaused
                  ? "bg-[#00C9EF] text-[#03091F] hover:brightness-110"
                  : "border border-[#FFDF00]/60 bg-[#FFDF00]/16 text-[#FFDF00] hover:bg-[#FFDF00]/24"
              }`}
            >
              {isPaused ? (
                <>
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Pause</span>
                </>
              )}
            </button>
          )}

          {/* Time adjustments (-5m, -1m, +1m, +5m) */}
          {!isFinished && (
            <div
              role="group"
              aria-label="Time adjustments"
              className="flex items-center gap-1 border-x border-white/10 px-1.5 sm:px-2"
            >
              {TIME_ADJUSTMENTS.map((adj) => (
                <button
                  key={adj.label}
                  type="button"
                  disabled={!canAdjustTime || isSecondaryTab}
                  onClick={() => onAdjustTime(adj.deltaMs)}
                  aria-label={adj.ariaLabel}
                  className="font-tech-mono min-h-[40px] rounded-lg border border-white/14 bg-[#03091F]/85 px-2.5 py-1.5 text-xs font-bold text-white/90 transition-all hover:border-[#00C9EF]/65 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  {adj.label}
                </button>
              ))}
            </div>
          )}

          {/* Edit Settings */}
          <button
            type="button"
            disabled={isSecondaryTab}
            onClick={onOpenSettings}
            aria-label="Edit duration and settings (Shortcut: E)"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-white/14 bg-[#03091F]/85 px-3 py-2 text-xs font-semibold text-[#D8E3F6] transition-all hover:border-[#00C9EF]/65 hover:text-white active:scale-95 disabled:opacity-45"
          >
            <Settings className="h-4 w-4 text-[#00C9EF]" aria-hidden="true" />
            <span className="hidden lg:inline">Settings</span>
          </button>

          {/* Reset */}
          <button
            type="button"
            disabled={isSecondaryTab}
            onClick={onRequestReset}
            aria-label="Reset timer (Shortcut: R)"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#FF1035]/45 bg-[#FF1035]/14 px-3 py-2 text-xs font-semibold text-[#FF7A90] transition-all hover:border-[#FF1035] hover:bg-[#FF1035]/24 hover:text-white active:scale-95 disabled:opacity-45"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span className="hidden lg:inline">Reset</span>
          </button>

          {/* Sound Toggle + Inline Volume Slider */}
          <div className="flex items-center gap-2 rounded-lg border border-white/14 bg-[#03091F]/85 px-2 py-1">
            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              aria-label={
                soundEnabled
                  ? "Mute sound cues (Shortcut: M)"
                  : "Unmute sound cues (Shortcut: M)"
              }
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white/90 transition-colors hover:bg-white/10 hover:text-white"
            >
              {soundEnabled && !isSecondaryTab ? (
                <Volume2 className="h-4 w-4 text-[#00C9EF]" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#8498B8]" aria-hidden="true" />
              )}
            </button>

            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={soundEnabled && !isSecondaryTab ? volumePercent : 0}
              onChange={(e) =>
                onChangeVolume(Number.parseInt(e.target.value, 10) / 100)
              }
              aria-label="Audio volume"
              className="mlh-range hidden h-1.5 w-20 sm:block"
            />
          </div>

          {/* Fullscreen Toggle */}
          {fullscreenSupported && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-pressed={isFullscreen}
              aria-label={
                isFullscreen
                  ? "Exit fullscreen (Shortcut: F)"
                  : "Enter fullscreen (Shortcut: F)"
              }
              className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border border-white/14 bg-[#03091F]/85 px-2.5 py-2 text-white/90 transition-all hover:border-[#00C9EF]/65 hover:text-white active:scale-95"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4 text-[#00C9EF]" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4 text-[#00C9EF]" aria-hidden="true" />
              )}
            </button>
          )}

          {/* Help / Shortcuts */}
          <button
            type="button"
            onClick={onOpenHelp}
            aria-label="Keyboard shortcuts and help"
            className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border border-white/14 bg-[#03091F]/85 px-2.5 py-2 text-[#8498B8] transition-all hover:border-[#00C9EF]/65 hover:text-white active:scale-95"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </nav>
    </>
  );
}
