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

/**
 * High-frequency ascending horror-thriller pitch scale (10 -> 1, Hz).
 * Climbs sharply into piercing upper-register frequencies for intense tension.
 */
const PRESTART_FREQ_BY_SEC: Record<number, number> = {
  10: 1108.73, // C#6
  9: 1174.66,  // D6
  8: 1244.51,  // D#6
  7: 1396.91,  // F6
  6: 1479.98,  // F#6
  5: 1661.22,  // G#6
  4: 1760.0,   // A6
  3: 2093.0,   // C7  (piercing thriller surge)
  2: 2349.32,  // D7  (intense horror sting)
  1: 2793.83,  // F7  (peak climax before GO!)
};

/** Even sharper high-frequency urgency table for the Final 10 Seconds */
const FINAL_FREQ_BY_SEC: Record<number, number> = {
  10: 1318.51, // E6
  9: 1396.91,  // F6
  8: 1567.98,  // G6
  7: 1661.22,  // G#6
  6: 1864.66,  // A#6
  5: 1975.53,  // B6
  4: 2217.46,  // C#7
  3: 2489.02,  // D#7
  2: 2793.83,  // F7
  1: 3135.96,  // G7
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
      // Boosted loudness curve (up to 1.45x pre-limiter drive) for commanding speaker output
      const targetGain = enabled ? clampedVol * 1.45 : 0;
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

      // High-output horror mastering chain:
      // input (boosted) -> high-presence shelf (+4.5dB @ 2.4kHz) -> tight brickwall compressor -> masterGain -> destination
      const input = ctx.createGain();
      input.gain.value = 1.35;

      const presenceEq = ctx.createBiquadFilter();
      presenceEq.type = "highshelf";
      presenceEq.frequency.value = 2400;
      presenceEq.gain.value = 4.5;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -8;
      compressor.knee.value = 8;
      compressor.ratio.value = 10;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.1;

      const masterGain = ctx.createGain();
      masterGain.gain.value = enabledRef.current ? volumeRef.current * 1.45 : 0;

      input.connect(presenceEq);
      presenceEq.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Reusable 0.8s white-noise buffer for eerie metallic scrapes, whispers & cinematic sweeps
      const sampleRate = ctx.sampleRate || 44100;
      const length = Math.floor(sampleRate * 0.8);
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

  const registerSource = useCallback(
    (src: AudioScheduledSourceNode, cleanupNodes: AudioNode[]) => {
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
    },
    []
  );

  const scheduleVoice = useCallback(
    (opts: {
      freq: number;
      endFreq?: number;
      detuneCents?: number;
      offsetSec?: number;
      durationSec: number;
      attackSec?: number;
      peakGain: number;
      type?: OscillatorType;
      filterType?: BiquadFilterType;
      filterFreq?: number;
      filterQ?: number;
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
        const attack = opts.attackSec ?? 0.004;
        const osc = bus.ctx.createOscillator();
        const gain = bus.ctx.createGain();

        osc.type = opts.type ?? "sawtooth";
        osc.frequency.setValueAtTime(opts.freq, now);
        if (opts.detuneCents !== undefined) {
          osc.detune.setValueAtTime(opts.detuneCents, now);
        }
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
          filter.type = opts.filterType ?? "lowpass";
          filter.frequency.setValueAtTime(opts.filterFreq, now);
          if (opts.filterQ !== undefined) {
            filter.Q.value = opts.filterQ;
          }
          osc.connect(filter);
          filter.connect(gain);
          cleanupNodes.push(filter);
        } else {
          osc.connect(gain);
        }

        gain.connect(bus.input);
        registerSource(osc, cleanupNodes);

        osc.start(now);
        osc.stop(now + opts.durationSec + 0.03);
      } catch {
        // audio must never disturb timer accuracy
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
      q?: number;
      peakGain: number;
      forceWhenMuted?: boolean;
    }) => {
      if (!enabledRef.current && !opts.forceWhenMuted) return;
      const bus = ensureBus();
      if (!bus || bus.ctx.state !== "running") return;

      try {
        const now = bus.ctx.currentTime + (opts.offsetSec ?? 0);
        const src = bus.ctx.createBufferSource();
        src.buffer = bus.noiseBuffer;

        const filter = bus.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.value = opts.q ?? 3.5;
        filter.frequency.setValueAtTime(opts.startFreq, now);
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(80, opts.endFreq),
          now + opts.durationSec
        );

        const gain = bus.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(opts.peakGain, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.durationSec);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(bus.input);
        registerSource(src, [src, filter, gain]);

        src.start(now);
        src.stop(now + opts.durationSec + 0.03);
      } catch {
        // ignore
      }
    },
    [ensureBus, registerSource]
  );

  /**
   * Unique Horror-Thriller 10 -> 1 Countdown:
   * - Piercing high-frequency metallic waterphone/bell stings with eerie pitch bend
   * - Dissonant tritone (1.414x) + minor-second (1.059x) horror overtone clash
   * - Visceral dread sub-bass heartbeat boom (intensifying into double-slam on 3-2-1)
   * - Sharp metallic blade/whisper noise transient
   */
  const playPrestartTick = useCallback(
    (second: number) => {
      if (second <= 0) return;
      const freq = PRESTART_FREQ_BY_SEC[second] ?? 1108.73;
      const intensity = Math.max(0, Math.min(1, (11 - second) / 10)); // 0.1 -> 1.0
      const isFinalThree = second <= 3;

      // 1. Razor-sharp high-frequency horror lead with eerie upward bend
      scheduleVoice({
        freq,
        endFreq: freq * (isFinalThree ? 1.075 : 1.032),
        durationSec: isFinalThree ? 0.42 : 0.28,
        attackSec: 0.003,
        peakGain: 0.44 + intensity * 0.2,
        type: "sawtooth",
        filterType: "bandpass",
        filterFreq: Math.min(7200, freq * 1.45),
        filterQ: 2.2,
      });

      // 2. Haunting dissonant tritone ghost-bell (1.4142x) — iconic horror cinema chill
      scheduleVoice({
        freq: freq * 1.4142,
        endFreq: freq * 1.38,
        detuneCents: 18,
        offsetSec: 0.006,
        durationSec: isFinalThree ? 0.46 : 0.3,
        attackSec: 0.004,
        peakGain: 0.26 + intensity * 0.16,
        type: "triangle",
      });

      // 3. Piercing minor-second metallic shriek harmonic (1.0595x) for eerie unease
      scheduleVoice({
        freq: freq * 1.0595,
        endFreq: freq * (isFinalThree ? 1.14 : 1.04),
        detuneCents: -14,
        durationSec: isFinalThree ? 0.38 : 0.22,
        attackSec: 0.005,
        peakGain: 0.22 + intensity * 0.15,
        type: "square",
        filterType: "highpass",
        filterFreq: 1400,
      });

      // 4. Dread sub-bass horror heartbeat drop on every single second
      scheduleVoice({
        freq: isFinalThree ? 132 : 104,
        endFreq: 34,
        durationSec: isFinalThree ? 0.36 : 0.24,
        attackSec: 0.003,
        peakGain: isFinalThree ? 0.72 : 0.48 + intensity * 0.14,
        type: "sine",
      });

      // 5. Sharp metallic scrape / horror sting noise transient
      scheduleNoiseSweep({
        offsetSec: 0,
        durationSec: isFinalThree ? 0.22 : 0.12,
        startFreq: 2800 + intensity * 1800,
        endFreq: 6800,
        q: 4.5,
        peakGain: 0.24 + intensity * 0.14,
      });

      // 6. Final 3 seconds: dramatic horror double-heartbeat & eerie high ghost echo!
      if (isFinalThree) {
        scheduleVoice({
          freq: 98,
          endFreq: 32,
          offsetSec: 0.14,
          durationSec: 0.24,
          attackSec: 0.004,
          peakGain: second === 1 ? 0.65 : 0.48,
          type: "sine",
        });

        scheduleVoice({
          freq: Math.min(5200, freq * 1.5),
          endFreq: Math.min(5800, freq * 1.62),
          offsetSec: 0.04,
          durationSec: 0.34,
          attackSec: 0.008,
          peakGain: second === 1 ? 0.32 : 0.22,
          type: "sine",
        });
      }
    },
    [scheduleVoice, scheduleNoiseSweep]
  );

  /**
   * Explosive Dark-Thriller / Cinematic Sci-Fi "GO!" Ignition:
   * Massive BRAAM bass drop + high-frequency horror-to-triumph surge + metallic whoosh
   */
  const playGo = useCallback(() => {
    // Massive cinematic sub-bass BRAAM impact
    scheduleVoice({
      freq: 155,
      endFreq: 34,
      durationSec: 0.72,
      attackSec: 0.003,
      peakGain: 0.85,
      type: "sine",
    });
    scheduleVoice({
      freq: 110,
      endFreq: 55,
      durationSec: 0.65,
      attackSec: 0.006,
      peakGain: 0.45,
      type: "sawtooth",
      filterType: "lowpass",
      filterFreq: 480,
    });

    // Piercing high-frequency launch fanfare surge (C6 -> G6 -> C7 -> E7)
    const chord = [
      { freq: 1046.5, offset: 0.0, dur: 0.68, gain: 0.38 },
      { freq: 1567.98, offset: 0.04, dur: 0.72, gain: 0.36 },
      { freq: 2093.0, offset: 0.08, dur: 0.78, gain: 0.38 },
      { freq: 2637.02, offset: 0.12, dur: 0.82, gain: 0.3 },
    ];
    for (const note of chord) {
      scheduleVoice({
        freq: note.freq,
        endFreq: note.freq * 1.015,
        offsetSec: note.offset,
        durationSec: note.dur,
        attackSec: 0.006,
        peakGain: note.gain,
        type: "sawtooth",
        filterType: "lowpass",
        filterFreq: 6800,
      });
    }

    // Dramatic high-frequency metallic air-rip sweep
    scheduleNoiseSweep({
      offsetSec: 0,
      durationSec: 0.58,
      startFreq: 1200,
      endFreq: 7600,
      q: 2.4,
      peakGain: 0.36,
    });
  }, [scheduleVoice, scheduleNoiseSweep]);

  /** Eerie high-clarity milestone warning chimes (30m / 10m / 5m / 1m) */
  const playWarning = useCallback(
    (level: WarningLevel) => {
      if (level === "critical60") {
        // Urgent tense 3-sting horror warning
        scheduleVoice({ freq: 1396.91, offsetSec: 0, durationSec: 0.24, peakGain: 0.42, type: "sawtooth", filterFreq: 4200 });
        scheduleVoice({ freq: 1975.53, offsetSec: 0.14, durationSec: 0.26, peakGain: 0.44, type: "sawtooth", filterFreq: 4800 });
        scheduleVoice({ freq: 2489.02, offsetSec: 0.28, durationSec: 0.42, peakGain: 0.48, type: "triangle" });
        scheduleVoice({ freq: 110, endFreq: 40, offsetSec: 0, durationSec: 0.35, peakGain: 0.55, type: "sine" });
      } else if (level === "warn5") {
        scheduleVoice({ freq: 1174.66, offsetSec: 0, durationSec: 0.26, peakGain: 0.36, type: "triangle" });
        scheduleVoice({ freq: 1661.22, offsetSec: 0.16, durationSec: 0.36, peakGain: 0.4, type: "triangle" });
        scheduleVoice({ freq: 95, endFreq: 42, offsetSec: 0, durationSec: 0.25, peakGain: 0.42, type: "sine" });
      } else {
        scheduleVoice({ freq: 1046.5, offsetSec: 0, durationSec: 0.24, peakGain: 0.3, type: "triangle" });
        scheduleVoice({ freq: 1479.98, offsetSec: 0.18, durationSec: 0.32, peakGain: 0.34, type: "triangle" });
      }
    },
    [scheduleVoice]
  );

  /** High-frequency intense horror pulse for the Final 10 Seconds */
  const playFinalTick = useCallback(
    (second: number) => {
      if (second <= 0) return;
      const freq = FINAL_FREQ_BY_SEC[second] ?? 1318.51;
      const intensity = Math.max(0, Math.min(1, (11 - second) / 10));
      const isFinalThree = second <= 3;

      // Piercing high-frequency siren-bell sting
      scheduleVoice({
        freq,
        endFreq: freq * (isFinalThree ? 1.1 : 1.04),
        durationSec: isFinalThree ? 0.36 : 0.22,
        attackSec: 0.002,
        peakGain: 0.48 + intensity * 0.2,
        type: "sawtooth",
        filterType: "bandpass",
        filterFreq: Math.min(7800, freq * 1.4),
        filterQ: 2.0,
      });

      // Dissonant horror tritone shimmer
      scheduleVoice({
        freq: freq * 1.4142,
        endFreq: freq * 1.36,
        durationSec: isFinalThree ? 0.38 : 0.24,
        attackSec: 0.003,
        peakGain: 0.28 + intensity * 0.16,
        type: "triangle",
      });

      // Visceral bass thump
      scheduleVoice({
        freq: isFinalThree ? 140 : 108,
        endFreq: 36,
        durationSec: isFinalThree ? 0.32 : 0.2,
        attackSec: 0.003,
        peakGain: isFinalThree ? 0.72 : 0.48,
        type: "sine",
      });

      // Metallic scrape sting
      scheduleNoiseSweep({
        offsetSec: 0,
        durationSec: isFinalThree ? 0.2 : 0.1,
        startFreq: 3400,
        endFreq: 7400,
        q: 4.5,
        peakGain: 0.26 + intensity * 0.14,
      });

      if (isFinalThree) {
        scheduleVoice({
          freq: 100,
          endFreq: 34,
          offsetSec: 0.13,
          durationSec: 0.22,
          attackSec: 0.003,
          peakGain: 0.62,
          type: "sine",
        });
      }
    },
    [scheduleVoice, scheduleNoiseSweep]
  );

  /** Terrifyingly powerful dark-cinema BRAAM + piercing bell finale for TIME'S UP! */
  const playCompletion = useCallback(() => {
    // Huge low-end horror BRAAM drop
    scheduleVoice({
      freq: 145,
      endFreq: 30,
      durationSec: 1.45,
      attackSec: 0.004,
      peakGain: 0.9,
      type: "sine",
    });
    scheduleVoice({
      freq: 92.5, // F#2 dark brass rumble
      endFreq: 65.41, // C2
      durationSec: 1.5,
      attackSec: 0.01,
      peakGain: 0.55,
      type: "sawtooth",
      filterType: "lowpass",
      filterFreq: 520,
    });

    // 3-hit piercing descending horror bell stabs (F#7 -> D#7 -> C7)
    scheduleVoice({ freq: 2959.96, offsetSec: 0.0, durationSec: 0.36, peakGain: 0.44, type: "sawtooth", filterFreq: 6400 });
    scheduleVoice({ freq: 2093.0, offsetSec: 0.0, durationSec: 0.38, peakGain: 0.38, type: "triangle" });

    scheduleVoice({ freq: 2489.02, offsetSec: 0.24, durationSec: 0.38, peakGain: 0.46, type: "sawtooth", filterFreq: 6000 });
    scheduleVoice({ freq: 1760.0, offsetSec: 0.24, durationSec: 0.4, peakGain: 0.4, type: "triangle" });

    // Final haunting sustained dissonant toll (C6 + F#6 tritone + C7)
    scheduleVoice({ freq: 2093.0, offsetSec: 0.5, durationSec: 1.45, attackSec: 0.008, peakGain: 0.46, type: "sawtooth", filterFreq: 5200 });
    scheduleVoice({ freq: 1479.98, offsetSec: 0.5, durationSec: 1.5, attackSec: 0.008, peakGain: 0.38, type: "triangle" });
    scheduleVoice({ freq: 1046.5, offsetSec: 0.5, durationSec: 1.55, attackSec: 0.01, peakGain: 0.44, type: "sawtooth", filterFreq: 3200 });

    // Metallic horror shatter sweep
    scheduleNoiseSweep({
      offsetSec: 0,
      durationSec: 0.72,
      startFreq: 5200,
      endFreq: 1400,
      q: 2.2,
      peakGain: 0.38,
    });
  }, [scheduleVoice, scheduleNoiseSweep]);

  /** Previews the new high-frequency horror countdown sting for speaker volume checks */
  const playTestTone = useCallback(() => {
    void unlock().then((ok) => {
      if (!ok) return;
      scheduleVoice({
        freq: 1760,
        endFreq: 1865,
        offsetSec: 0,
        durationSec: 0.28,
        peakGain: 0.48,
        type: "sawtooth",
        filterType: "bandpass",
        filterFreq: 2600,
        filterQ: 2.0,
        forceWhenMuted: true,
      });
      scheduleVoice({
        freq: 1760 * 1.4142,
        endFreq: 1760 * 1.38,
        offsetSec: 0.005,
        durationSec: 0.32,
        peakGain: 0.3,
        type: "triangle",
        forceWhenMuted: true,
      });
      scheduleVoice({
        freq: 120,
        endFreq: 36,
        offsetSec: 0,
        durationSec: 0.26,
        peakGain: 0.62,
        type: "sine",
        forceWhenMuted: true,
      });
      scheduleNoiseSweep({
        offsetSec: 0,
        durationSec: 0.16,
        startFreq: 3000,
        endFreq: 6800,
        q: 4.0,
        peakGain: 0.26,
        forceWhenMuted: true,
      });
    });
  }, [unlock, scheduleVoice, scheduleNoiseSweep]);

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
