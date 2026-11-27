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
  playTestTone: () => void;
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

/** Ascending pitch table for seconds 10 -> 1 (Hz), building intensity toward zero */
const PRESTART_FREQ_BY_SEC: Record<number, number> = {
  10: 622.25, // D#5
  9: 659.25,  // E5
  8: 698.46,  // F5
  7: 739.99,  // F#5
  6: 783.99,  // G5
  5: 830.61,  // G#5
  4: 880.0,   // A5
  3: 987.77,  // B5  (energetic surge)
  2: 1108.73, // C#6 (higher surge)
  1: 1318.51, // E6  (peak tension before GO!)
};

const FINAL_FREQ_BY_SEC: Record<number, number> = {
  10: 783.99,
  9: 830.61,
  8: 880.0,
  7: 932.33,
  6: 987.77,
  5: 1046.5,
  4: 1108.73,
  3: 1174.66,
  2: 1318.51,
  1: 1479.98,
};

interface AudioBus {
  ctx: AudioContext;
  input: GainNode;
  masterGain: GainNode;
  noiseBuffer: AudioBuffer;
}

export function useAudio(enabled: boolean, volume: number): UseAudioReturn {
  const busRef = useRef<AudioBus | null>(null);
  const activeSourcesRef = useRef<Set<AudioScheduledSourceNode>>(new Set());
  const enabledRef = useRef(enabled);
  const volumeRef = useRef(Math.max(0, Math.min(1, volume)));

  const audioSupported = useSyncExternalStore(
    subscribeNoop,
    () => Boolean(getAudioContextConstructor()),
    () => true
  );
  const [audioBlocked, setAudioBlocked] = useState(false);

  const stopAllActive = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    activeSourcesRef.current.clear();
  }, []);

  useEffect(() => {
    enabledRef.current = enabled;
    const clampedVol = Math.max(0, Math.min(1, volume));
    volumeRef.current = clampedVol;

    const bus = busRef.current;
    if (bus) {
      const targetGain = enabled ? clampedVol : 0;
      try {
        bus.masterGain.gain.setTargetAtTime(targetGain, bus.ctx.currentTime, 0.015);
      } catch {
        bus.masterGain.gain.value = targetGain;
      }
    }

    if (!enabled) {
      stopAllActive();
    }
  }, [enabled, volume, stopAllActive]);

  useEffect(() => {
    const activeSources = activeSourcesRef.current;
    return () => {
      for (const src of activeSources) {
        try {
          src.stop();
        } catch {
          // ignore
        }
      }
      activeSources.clear();
      if (busRef.current) {
        busRef.current.ctx.close().catch(() => {});
        busRef.current = null;
      }
    };
  }, []);

  const ensureBus = useCallback((): AudioBus | null => {
    if (busRef.current) return busRef.current;
    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) return null;

    try {
      const ctx = new AudioCtx();

      // Mastering chain: input -> clarity high-shelf -> compressor (prevents PA clipping) -> masterGain -> destination
      const input = ctx.createGain();
      input.gain.value = 1.0;

      const clarityEq = ctx.createBiquadFilter();
      clarityEq.type = "highshelf";
      clarityEq.frequency.value = 2800;
      clarityEq.gain.value = 2.0;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -10;
      compressor.knee.value = 14;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.14;

      const masterGain = ctx.createGain();
      masterGain.gain.value = enabledRef.current ? volumeRef.current : 0;

      input.connect(clarityEq);
      clarityEq.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Reusable 0.6s white-noise buffer for cinematic GO whoosh & crisp transients
      const sampleRate = ctx.sampleRate || 44100;
      const length = Math.floor(sampleRate * 0.6);
      const noiseBuffer = ctx.createBuffer(1, length, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      busRef.current = { ctx, input, masterGain, noiseBuffer };
      return busRef.current;
    } catch {
      return null;
    }
  }, []);

  const unlock = useCallback(async (): Promise<boolean> => {
    const bus = ensureBus();
    if (!bus) return false;
    if (bus.ctx.state === "running") {
      setAudioBlocked(false);
      return true;
    }
    try {
      await bus.ctx.resume();
      const running = (bus.ctx.state as AudioContextState) === "running";
      setAudioBlocked(!running);
      return running;
    } catch {
      setAudioBlocked(true);
      return false;
    }
  }, [ensureBus]);

  const registerSource = useCallback((src: AudioScheduledSourceNode, cleanupNodes: AudioNode[]) => {
    activeSourcesRef.current.add(src);
    src.onended = () => {
      activeSourcesRef.current.delete(src);
      for (const node of cleanupNodes) {
        try {
          node.disconnect();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const scheduleVoice = useCallback(
    (opts: {
      freq: number;
      endFreq?: number;
      offsetSec?: number;
      durationSec: number;
      attackSec?: number;
      peakGain: number;
      type?: OscillatorType;
      filterFreq?: number;
      forceWhenMuted?: boolean;
    }) => {
      if (!enabledRef.current && !opts.forceWhenMuted) return;
      const bus = ensureBus();
      if (!bus) return;
      if (bus.ctx.state === "suspended") {
        bus.ctx.resume().catch(() => setAudioBlocked(true));
      }
      if (bus.ctx.state !== "running") return;

      try {
        const now = bus.ctx.currentTime + (opts.offsetSec ?? 0);
        const attack = opts.attackSec ?? 0.005;
        const osc = bus.ctx.createOscillator();
        const gain = bus.ctx.createGain();

        osc.type = opts.type ?? "triangle";
        osc.frequency.setValueAtTime(opts.freq, now);
        if (opts.endFreq !== undefined) {
          osc.frequency.exponentialRampToValueAtTime(
            Math.max(20, opts.endFreq),
            now + opts.durationSec
          );
        }

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(opts.peakGain, now + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.durationSec);

        const cleanupNodes: AudioNode[] = [osc, gain];
        if (opts.filterFreq !== undefined) {
          const filter = bus.ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(opts.filterFreq, now);
          osc.connect(filter);
          filter.connect(gain);
          cleanupNodes.push(filter);
        } else {
          osc.connect(gain);
        }

        gain.connect(bus.input);
        registerSource(osc, cleanupNodes);

        osc.start(now);
        osc.stop(now + opts.durationSec + 0.02);
      } catch {
        // audio must never throw or disturb timer accuracy
      }
    },
    [ensureBus, registerSource]
  );

  const scheduleNoiseSweep = useCallback(
    (opts: {
      offsetSec?: number;
      durationSec: number;
      startFreq: number;
      endFreq: number;
      peakGain: number;
    }) => {
      if (!enabledRef.current) return;
      const bus = ensureBus();
      if (!bus || bus.ctx.state !== "running") return;

      try {
        const now = bus.ctx.currentTime + (opts.offsetSec ?? 0);
        const src = bus.ctx.createBufferSource();
        src.buffer = bus.noiseBuffer;

        const filter = bus.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.value = 1.8;
        filter.frequency.setValueAtTime(opts.startFreq, now);
        filter.frequency.exponentialRampToValueAtTime(
          opts.endFreq,
          now + opts.durationSec
        );

        const gain = bus.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(opts.peakGain, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.durationSec);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(bus.input);
        registerSource(src, [src, filter, gain]);

        src.start(now);
        src.stop(now + opts.durationSec + 0.02);
      } catch {
        // ignore
      }
    },
    [ensureBus, registerSource]
  );

  /** Punchy, rising digital broadcast tones for 10 -> 1 with dramatic 3-2-1 surge */
  const playPrestartTick = useCallback(
    (second: number) => {
      if (second <= 0) return;
      const freq = PRESTART_FREQ_BY_SEC[second] ?? 622.25;
      const intensity = Math.max(0, Math.min(1, (11 - second) / 10)); // 0.1 at 10 -> 1.0 at 1
      const isFinalThree = second <= 3;

      // 1. High-clarity primary digital tone
      scheduleVoice({
        freq,
        durationSec: isFinalThree ? 0.28 : 0.17,
        attackSec: 0.004,
        peakGain: 0.24 + intensity * 0.14,
        type: "triangle",
      });

      // 2. Crisp harmonic sheen (octave overtone) for speaker projection
      scheduleVoice({
        freq: freq * 2,
        durationSec: isFinalThree ? 0.16 : 0.09,
        attackSec: 0.003,
        peakGain: 0.09 + intensity * 0.08,
        type: "sine",
      });

      // 3. Sharp digital click transient for razor synchronization
      scheduleVoice({
        freq: 2600 + intensity * 900,
        endFreq: 1400,
        durationSec: 0.028,
        attackSec: 0.002,
        peakGain: 0.09,
        type: "sine",
      });

      // 4. Final 3 seconds: dramatic sub-bass impact + energetic fifth harmonic
      if (isFinalThree) {
        scheduleVoice({
          freq: second === 1 ? 135 : 115,
          endFreq: 46,
          durationSec: 0.24,
          attackSec: 0.004,
          peakGain: second === 1 ? 0.42 : 0.32,
          type: "sine",
        });

        scheduleVoice({
          freq: freq * 1.5,
          offsetSec: 0.015,
          durationSec: 0.24,
          attackSec: 0.006,
          peakGain: second === 1 ? 0.18 : 0.12,
          type: "triangle",
        });
      }
    },
    [scheduleVoice]
  );

  /** Distinctive cinematic launch ignition when GO! appears */
  const playGo = useCallback(() => {
    // Deep stadium launch drop
    scheduleVoice({
      freq: 150,
      endFreq: 42,
      durationSec: 0.52,
      attackSec: 0.004,
      peakGain: 0.48,
      type: "sine",
    });

    // Bright ascending broadcast launch chord (C5 -> G5 -> C6 -> E6)
    const chord = [
      { freq: 523.25, offset: 0.0, dur: 0.55, gain: 0.26 },
      { freq: 783.99, offset: 0.045, dur: 0.58, gain: 0.26 },
      { freq: 1046.5, offset: 0.09, dur: 0.65, gain: 0.28 },
      { freq: 1318.51, offset: 0.13, dur: 0.72, gain: 0.22 },
      { freq: 1567.98, offset: 0.16, dur: 0.75, gain: 0.14 },
    ];
    for (const note of chord) {
      scheduleVoice({
        freq: note.freq,
        offsetSec: note.offset,
        durationSec: note.dur,
        attackSec: 0.008,
        peakGain: note.gain,
        type: "triangle",
        filterFreq: 5200,
      });
    }

    // Airy high-tech energy sweep
    scheduleNoiseSweep({
      offsetSec: 0.0,
      durationSec: 0.42,
      startFreq: 900,
      endFreq: 4800,
      peakGain: 0.14,
    });
  }, [scheduleVoice, scheduleNoiseSweep]);

  /** Distinct telemetry milestone chimes for 30m / 10m / 5m / 1m */
  const playWarning = useCallback(
    (level: WarningLevel) => {
      if (level === "critical60") {
        scheduleVoice({ freq: 783.99, offsetSec: 0, durationSec: 0.2, peakGain: 0.28, type: "triangle" });
        scheduleVoice({ freq: 987.77, offsetSec: 0.14, durationSec: 0.22, peakGain: 0.3, type: "triangle" });
        scheduleVoice({ freq: 1174.66, offsetSec: 0.28, durationSec: 0.36, peakGain: 0.32, type: "triangle" });
      } else if (level === "warn5") {
        scheduleVoice({ freq: 659.25, offsetSec: 0, durationSec: 0.22, peakGain: 0.24, type: "triangle" });
        scheduleVoice({ freq: 880.0, offsetSec: 0.16, durationSec: 0.32, peakGain: 0.26, type: "triangle" });
      } else {
        scheduleVoice({ freq: 587.33, offsetSec: 0, durationSec: 0.22, peakGain: 0.2, type: "sine" });
        scheduleVoice({ freq: 880.0, offsetSec: 0.18, durationSec: 0.28, peakGain: 0.22, type: "triangle" });
      }
    },
    [scheduleVoice]
  );

  /** High-urgency escalating final 10 seconds ticks */
  const playFinalTick = useCallback(
    (second: number) => {
      if (second <= 0) return;
      const freq = FINAL_FREQ_BY_SEC[second] ?? 880;
      const isFinalThree = second <= 3;

      scheduleVoice({
        freq,
        durationSec: isFinalThree ? 0.24 : 0.15,
        attackSec: 0.003,
        peakGain: isFinalThree ? 0.36 : 0.26,
        type: "triangle",
      });
      scheduleVoice({
        freq: freq * 2,
        durationSec: 0.09,
        attackSec: 0.002,
        peakGain: isFinalThree ? 0.16 : 0.1,
        type: "sine",
      });

      if (isFinalThree) {
        scheduleVoice({
          freq: 130,
          endFreq: 48,
          durationSec: 0.22,
          attackSec: 0.004,
          peakGain: 0.38,
          type: "sine",
        });
      }
    },
    [scheduleVoice]
  );

  /** Commanding arena finale for TIME'S UP! */
  const playCompletion = useCallback(() => {
    // Deep low-end impact hit
    scheduleVoice({
      freq: 140,
      endFreq: 38,
      durationSec: 0.85,
      attackSec: 0.005,
      peakGain: 0.5,
      type: "sine",
    });

    // Authoritative 3-stage descending broadcast horn/chime resolution
    // Hit 1
    scheduleVoice({ freq: 880.0, offsetSec: 0.0, durationSec: 0.34, peakGain: 0.28, type: "sawtooth", filterFreq: 2600 });
    scheduleVoice({ freq: 440.0, offsetSec: 0.0, durationSec: 0.36, peakGain: 0.24, type: "triangle" });
    // Hit 2
    scheduleVoice({ freq: 739.99, offsetSec: 0.26, durationSec: 0.34, peakGain: 0.28, type: "sawtooth", filterFreq: 2400 });
    scheduleVoice({ freq: 369.99, offsetSec: 0.26, durationSec: 0.36, peakGain: 0.24, type: "triangle" });
    // Final sustained chord resolve (D4 + A4 + D5 + F#5)
    scheduleVoice({ freq: 587.33, offsetSec: 0.52, durationSec: 1.25, attackSec: 0.01, peakGain: 0.3, type: "sawtooth", filterFreq: 2200 });
    scheduleVoice({ freq: 440.0, offsetSec: 0.52, durationSec: 1.25, attackSec: 0.01, peakGain: 0.26, type: "triangle" });
    scheduleVoice({ freq: 293.66, offsetSec: 0.52, durationSec: 1.3, attackSec: 0.01, peakGain: 0.3, type: "triangle" });
    scheduleVoice({ freq: 1174.66, offsetSec: 0.52, durationSec: 1.0, attackSec: 0.015, peakGain: 0.14, type: "sine" });
  }, [scheduleVoice]);

  /** Short broadcast soundcheck cue for speaker verification */
  const playTestTone = useCallback(() => {
    void unlock().then((ok) => {
      if (!ok) return;
      scheduleVoice({ freq: 783.99, offsetSec: 0, durationSec: 0.16, peakGain: 0.26, type: "triangle", forceWhenMuted: true });
      scheduleVoice({ freq: 1046.5, offsetSec: 0.13, durationSec: 0.24, peakGain: 0.28, type: "triangle", forceWhenMuted: true });
    });
  }, [unlock, scheduleVoice]);

  return {
    audioSupported,
    audioBlocked,
    unlock,
    playPrestartTick,
    playGo,
    playWarning,
    playFinalTick,
    playCompletion,
    playTestTone,
    cancelAll: stopAllActive,
  };
}
