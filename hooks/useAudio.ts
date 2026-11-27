"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { WarningLevel } from "@/lib/timer/types";

export interface UseAudioReturn {
  audioSupported: boolean;
  audioBlocked: boolean;
  unlock: () => Promise<boolean>;
  playPrestartTick: (second: number) => void;
  playGo: () => void;
  playWarning: (level: WarningLevel) => void;
  playFinalTick: (second: number) => void;
  playCompletion: () => void;
  cancelAll: () => void;
}

const subscribeNoop = () => () => {};

function getAudioContextConstructor(): typeof AudioContext | undefined {
  if (typeof window === "undefined") return undefined;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  );
}

export function useAudio(enabled: boolean): UseAudioReturn {
  const ctxRef = useRef<AudioContext | null>(null);
  const activeNodesRef = useRef<Set<OscillatorNode>>(new Set());
  const enabledRef = useRef(enabled);

  const audioSupported = useSyncExternalStore(
    subscribeNoop,
    () => Boolean(getAudioContextConstructor()),
    () => true
  );
  const [audioBlocked, setAudioBlocked] = useState(false);

  useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled) {
      for (const osc of activeNodesRef.current) {
        try {
          osc.stop();
        } catch {
          // already stopped
        }
      }
      activeNodesRef.current.clear();
    }
  }, [enabled]);

  useEffect(() => {
    const activeNodes = activeNodesRef.current;
    return () => {
      for (const osc of activeNodes) {
        try {
          osc.stop();
        } catch {
          // ignore
        }
      }
      activeNodes.clear();
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, []);

  const ensureContext = useCallback((): AudioContext | null => {
    if (ctxRef.current) return ctxRef.current;
    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) return null;

    try {
      ctxRef.current = new AudioCtx();
      return ctxRef.current;
    } catch {
      return null;
    }
  }, []);

  const unlock = useCallback(async (): Promise<boolean> => {
    const ctx = ensureContext();
    if (!ctx) return false;
    if (ctx.state === "running") {
      setAudioBlocked(false);
      return true;
    }
    try {
      await ctx.resume();
      const running = (ctx.state as AudioContextState) === "running";
      setAudioBlocked(!running);
      return running;
    } catch {
      setAudioBlocked(true);
      return false;
    }
  }, [ensureContext]);

  const cancelAll = useCallback(() => {
    for (const osc of activeNodesRef.current) {
      try {
        osc.stop();
      } catch {
        // ignore
      }
    }
    activeNodesRef.current.clear();
  }, []);

  const scheduleTone = useCallback(
    (
      freq: number,
      startOffsetSec: number,
      durationSec: number,
      peakGain: number,
      type: OscillatorType = "sine"
    ) => {
      if (!enabledRef.current) return;
      const ctx = ensureContext();
      if (!ctx) return;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => setAudioBlocked(true));
      }
      if (ctx.state !== "running") return;

      try {
        const now = ctx.currentTime + startOffsetSec;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

        osc.connect(gain);
        gain.connect(ctx.destination);

        activeNodesRef.current.add(osc);
        osc.onended = () => {
          activeNodesRef.current.delete(osc);
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {
            // ignore
          }
        };

        osc.start(now);
        osc.stop(now + durationSec + 0.02);
      } catch {
        // never let audio failure impact timer
      }
    },
    [ensureContext]
  );

  const playPrestartTick = useCallback(
    (second: number) => {
      if (second <= 0) return;
      if (second === 1) {
        scheduleTone(880, 0, 0.22, 0.22, "triangle");
        scheduleTone(440, 0, 0.22, 0.12, "sine");
      } else if (second <= 3) {
        scheduleTone(740, 0, 0.18, 0.2, "triangle");
      } else {
        scheduleTone(587.33, 0, 0.12, 0.14, "sine");
      }
    },
    [scheduleTone]
  );

  const playGo = useCallback(() => {
    scheduleTone(523.25, 0, 0.28, 0.2, "triangle");
    scheduleTone(783.99, 0.07, 0.34, 0.22, "triangle");
    scheduleTone(1046.5, 0.14, 0.45, 0.24, "sine");
  }, [scheduleTone]);

  const playWarning = useCallback(
    (level: WarningLevel) => {
      if (level === "critical60") {
        scheduleTone(659.25, 0, 0.2, 0.2, "triangle");
        scheduleTone(880, 0.16, 0.28, 0.22, "triangle");
      } else if (level === "warn5") {
        scheduleTone(587.33, 0, 0.22, 0.18, "sine");
        scheduleTone(783.99, 0.18, 0.26, 0.18, "sine");
      } else {
        scheduleTone(523.25, 0, 0.22, 0.15, "sine");
        scheduleTone(659.25, 0.18, 0.24, 0.15, "sine");
      }
    },
    [scheduleTone]
  );

  const playFinalTick = useCallback(
    (second: number) => {
      if (second <= 0) return;
      if (second <= 3) {
        scheduleTone(987.77, 0, 0.2, 0.24, "triangle");
        scheduleTone(493.88, 0, 0.2, 0.12, "sine");
      } else {
        scheduleTone(783.99, 0, 0.14, 0.17, "triangle");
      }
    },
    [scheduleTone]
  );

  const playCompletion = useCallback(() => {
    scheduleTone(880, 0, 0.36, 0.24, "triangle");
    scheduleTone(659.25, 0.26, 0.38, 0.24, "triangle");
    scheduleTone(523.25, 0.54, 0.85, 0.28, "triangle");
    scheduleTone(261.63, 0.54, 0.9, 0.18, "sine");
  }, [scheduleTone]);

  return {
    audioSupported,
    audioBlocked,
    unlock,
    playPrestartTick,
    playGo,
    playWarning,
    playFinalTick,
    playCompletion,
    cancelAll,
  };
}
