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
 * Piercing high-frequency horror-thriller pitch scale (10 -> 1, Hz).
 * Climbs into razor-sharp upper-register waterphone/shriek frequencies.
 */
const PRESTART_FREQ_BY_SEC: Record<number, number> = {
  10: 1567.98, // G6
  9: 1661.22,  // G#6
  8: 1864.66,  // A#6
  7: 1975.53,  // B6
  6: 2217.46,  // C#7
  5: 2489.02,  // D#7
  4: 2637.02,  // E7
  3: 3135.96,  // G7  (terrifying high surge)
  2: 3520.0,   // A7  (piercing horror shriek)
  1: 3951.07,  // B7  (maximum horror climax before GO!)
};

/** Extreme high-frequency dread scale for Final 10 Seconds */
const FINAL_FREQ_BY_SEC: Record<number, number> = {
  10: 1760.0,  // A6
  9: 1975.53,  // B6
  8: 2093.0,   // C7
  7: 2349.32,  // D7
  6: 2637.02,  // E7
  5: 2793.83,  // F7
  4: 3135.96,  // G7
  3: 3520.0,   // A7
  2: 3951.07,  // B7
  1: 4186.01,  // C8
};

interface AudioBus {
  ctx: AudioContext;
  dryInput: GainNode;
  wetInput: GainNode;
  masterGain: GainNode;
  noiseBuffer: AudioBuffer;
}

/** Builds a smooth soft-clipping saturation curve for louder, grittier horror presence without harsh clipping */
function createHorrorDriveCurve(drive = 2.6): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
  }
  return curve;
}

/** Procedurally synthesizes a dark metallic cavern reverb impulse response (zero external audio files) */
function createDarkReverbImpulse(ctx: AudioContext, durationSec = 1.6): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.floor(sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      // Exponential dark decay with slight eerie metallic flutter
      const decay = Math.pow(1 - t, 2.8);
      const flutter = 0.85 + 0.15 * Math.sin(i * 0.0045 * (ch + 1));
      channelData[i] = (Math.random() * 2 - 1) * decay * flutter;
    }
  }
  return impulse;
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
      // High-output loudness curve (up to 1.85x controlled by limiter)
      const targetGain = enabled ? clampedVol * 1.85 : 0;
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

      // Mastering bus:
      // dryInput + (wetInput -> dark cavern Convolver -> reverbMix)
      // -> driveGain (1.75x) -> highPresenceEQ (+6dB @ 2.8kHz) -> soft-saturator WaveShaper
      // -> brickwall DynamicsCompressor -> masterGain (1.85x * volume) -> destination
      const dryInput = ctx.createGain();
      dryInput.gain.value = 1.0;

      const wetInput = ctx.createGain();
      wetInput.gain.value = 0.55;

      const sumBus = ctx.createGain();
      sumBus.gain.value = 1.75;

      dryInput.connect(sumBus);

      // Haunted cavern reverb send
      if (typeof ctx.createConvolver === "function") {
        const convolver = ctx.createConvolver();
        convolver.buffer = createDarkReverbImpulse(ctx, 1.5);

        const reverbFilter = ctx.createBiquadFilter();
        reverbFilter.type = "bandpass";
        reverbFilter.frequency.value = 1900;
        reverbFilter.Q.value = 0.7;

        wetInput.connect(convolver);
        convolver.connect(reverbFilter);
        reverbFilter.connect(sumBus);
      } else {
        wetInput.connect(sumBus);
      }

      const presenceEq = ctx.createBiquadFilter();
      presenceEq.type = "highshelf";
      presenceEq.frequency.value = 2800;
      presenceEq.gain.value = 6.0;

      const shaper = ctx.createWaveShaper();
      shaper.curve = createHorrorDriveCurve(2.4);
      shaper.oversample = "2x";

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -6;
      compressor.knee.value = 6;
      compressor.ratio.value = 12;
      compressor.attack.value = 0.0015;
      compressor.release.value = 0.09;

      const masterGain = ctx.createGain();
      masterGain.gain.value = enabledRef.current ? volumeRef.current * 1.85 : 0;

      sumBus.connect(presenceEq);
      presenceEq.connect(shaper);
      shaper.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Reusable 1.0s noise buffer for ghostly screams, metallic scrapes & risers
      const sampleRate = ctx.sampleRate || 44100;
      const length = Math.floor(sampleRate * 1.0);
      const noiseBuffer = ctx.createBuffer(1, length, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      busRef.current = { ctx, dryInput, wetInput, masterGain, noiseBuffer };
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

  /**
   * True FM Waterphone / Bowed-Metal Horror Synthesizer:
   * Uses inharmonic frequency modulation + eerie vibrato wobble + dark cavern reverb send.
   */
  const scheduleFmHorrorShriek = useCallback(
    (opts: {
      carrierFreq: number;
      endFreq: number;
      modRatio: number;
      modDepth: number;
      vibratoHz?: number;
      vibratoDepth?: number;
      offsetSec?: number;
      durationSec: number;
      attackSec?: number;
      peakGain: number;
      reverbSend?: number;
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

        const carrier = bus.ctx.createOscillator();
        carrier.type = "sawtooth";
        carrier.frequency.setValueAtTime(opts.carrierFreq, now);
        carrier.frequency.exponentialRampToValueAtTime(
          Math.max(40, opts.endFreq),
          now + opts.durationSec
        );

        // Inharmonic metallic FM modulator (gives eerie waterphone / bowed sawblade chill)
        const modulator = bus.ctx.createOscillator();
        modulator.type = "sine";
        modulator.frequency.setValueAtTime(opts.carrierFreq * opts.modRatio, now);
        modulator.frequency.exponentialRampToValueAtTime(
          Math.max(40, opts.endFreq * opts.modRatio * 1.04),
          now + opts.durationSec
        );

        const modGain = bus.ctx.createGain();
        modGain.gain.setValueAtTime(opts.modDepth, now);
        modGain.gain.exponentialRampToValueAtTime(
          Math.max(10, opts.modDepth * 0.25),
          now + opts.durationSec
        );

        modulator.connect(modGain);
        modGain.connect(carrier.frequency);

        const cleanupNodes: AudioNode[] = [carrier, modulator, modGain];

        // Optional creepy ghost vibrato wobble
        let vibOsc: OscillatorNode | null = null;
        if (opts.vibratoHz && opts.vibratoDepth) {
          vibOsc = bus.ctx.createOscillator();
          vibOsc.type = "sine";
          vibOsc.frequency.setValueAtTime(opts.vibratoHz, now);
          const vibGain = bus.ctx.createGain();
          vibGain.gain.setValueAtTime(opts.vibratoDepth, now);
          vibOsc.connect(vibGain);
          vibGain.connect(carrier.frequency);
          cleanupNodes.push(vibOsc, vibGain);
        }

        // Resonant high-frequency horror filter
        const filter = bus.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(Math.min(9000, opts.carrierFreq * 1.2), now);
        filter.Q.value = 1.6;

        const env = bus.ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(opts.peakGain, now + attack);
        env.gain.exponentialRampToValueAtTime(0.0001, now + opts.durationSec);

        carrier.connect(filter);
        filter.connect(env);
        env.connect(bus.dryInput);

        if ((opts.reverbSend ?? 0.65) > 0) {
          const wetSend = bus.ctx.createGain();
          wetSend.gain.value = opts.reverbSend ?? 0.65;
          env.connect(wetSend);
          wetSend.connect(bus.wetInput);
          cleanupNodes.push(wetSend);
        }

        cleanupNodes.push(filter, env);

        registerSource(carrier, cleanupNodes);
        registerSource(modulator, []);
        if (vibOsc) registerSource(vibOsc, []);

        const stopAt = now + opts.durationSec + 0.03;
        carrier.start(now);
        modulator.start(now);
        vibOsc?.start(now);
        carrier.stop(stopAt);
        modulator.stop(stopAt);
        vibOsc?.stop(stopAt);
      } catch {
        // audio must never disturb timer accuracy
      }
    },
    [ensureBus, registerSource]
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
      reverbSend?: number;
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

        gain.connect(bus.dryInput);
        if (opts.reverbSend && opts.reverbSend > 0) {
          const wet = bus.ctx.createGain();
          wet.gain.value = opts.reverbSend;
          gain.connect(wet);
          wet.connect(bus.wetInput);
          cleanupNodes.push(wet);
        }

        registerSource(osc, cleanupNodes);
        osc.start(now);
        osc.stop(now + opts.durationSec + 0.03);
      } catch {
        // ignore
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
      reverbSend?: number;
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
        filter.Q.value = opts.q ?? 4.0;
        filter.frequency.setValueAtTime(opts.startFreq, now);
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(80, opts.endFreq),
          now + opts.durationSec
        );

        const gain = bus.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(opts.peakGain, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.durationSec);

        const cleanupNodes: AudioNode[] = [src, filter, gain];
        src.connect(filter);
        filter.connect(gain);
        gain.connect(bus.dryInput);

        if ((opts.reverbSend ?? 0.5) > 0) {
          const wet = bus.ctx.createGain();
          wet.gain.value = opts.reverbSend ?? 0.5;
          gain.connect(wet);
          wet.connect(bus.wetInput);
          cleanupNodes.push(wet);
        }

        registerSource(src, cleanupNodes);
        src.start(now);
        src.stop(now + opts.durationSec + 0.03);
      } catch {
        // ignore
      }
    },
    [ensureBus, registerSource]
  );

  /**
   * Unmistakably Horror & Unique 10 -> 1 Launch Countdown:
   * 1. FM Bowed-Metal Waterphone Shriek (1568 Hz -> 3951 Hz) with eerie vibrato & cavern reverb
   * 2. Creepy Psycho-style dissonant microtonal violin/screech clash (minor 2nd + tritone)
   * 3. Thunderous dread heartbeat sub-boom (double-slam on 3, 2, 1)
   * 4. Razor-sharp metallic whisper/blade transient (3.6–8.8 kHz)
   */
  const playPrestartTick = useCallback(
    (second: number) => {
      if (second <= 0) return;
      const freq = PRESTART_FREQ_BY_SEC[second] ?? 1567.98;
      const intensity = Math.max(0, Math.min(1, (11 - second) / 10)); // 0.1 -> 1.0
      const isFinalThree = second <= 3;

      // 1. Signature FM Waterphone Horror Cry (high-frequency + wobbly metallic FM modulation)
      scheduleFmHorrorShriek({
        carrierFreq: freq,
        endFreq: freq * (isFinalThree ? 1.14 : 1.055),
        modRatio: isFinalThree ? 2.73 : 1.4142,
        modDepth: 260 + intensity * 620,
        vibratoHz: isFinalThree ? 12 : 7.5,
        vibratoDepth: isFinalThree ? 95 : 42,
        durationSec: isFinalThree ? 0.52 : 0.36,
        attackSec: 0.004,
        peakGain: 0.55 + intensity * 0.22,
        reverbSend: 0.85,
      });

      // 2. Dissonant Psycho-style screech cluster (minor 2nd + eerie downward ghost bend)
      scheduleVoice({
        freq: freq * 1.0595,
        endFreq: freq * (isFinalThree ? 1.22 : 1.02),
        detuneCents: -22,
        durationSec: isFinalThree ? 0.46 : 0.28,
        attackSec: 0.005,
        peakGain: 0.34 + intensity * 0.18,
        type: "sawtooth",
        filterType: "highpass",
        filterFreq: 1600,
        reverbSend: 0.75,
      });

      // 3. Haunting hollow tritone bell echo slightly delayed
      scheduleVoice({
        freq: freq * 0.7071, // lower tritone shadow
        endFreq: freq * 0.68,
        offsetSec: 0.015,
        durationSec: isFinalThree ? 0.5 : 0.34,
        attackSec: 0.006,
        peakGain: 0.3 + intensity * 0.14,
        type: "triangle",
        reverbSend: 0.9,
      });

      // 4. Thunderous horror sub-bass dread boom felt across the hall
      scheduleVoice({
        freq: isFinalThree ? 148 : 112,
        endFreq: 28,
        durationSec: isFinalThree ? 0.44 : 0.28,
        attackSec: 0.003,
        peakGain: isFinalThree ? 0.92 : 0.62 + intensity * 0.16,
        type: "sine",
        reverbSend: 0.2,
      });

      // 5. Razor metallic blade / eerie ghost whisper sweep
      scheduleNoiseSweep({
        offsetSec: 0,
        durationSec: isFinalThree ? 0.28 : 0.16,
        startFreq: 3400 + intensity * 2000,
        endFreq: 8600,
        q: 5.5,
        peakGain: 0.34 + intensity * 0.16,
        reverbSend: 0.7,
      });

      // 6. Final 3 seconds: terrifying double-heartbeat + rising horror violin screech!
      if (isFinalThree) {
        scheduleVoice({
          freq: 108,
          endFreq: 26,
          offsetSec: 0.15,
          durationSec: 0.3,
          attackSec: 0.003,
          peakGain: second === 1 ? 0.85 : 0.68,
          type: "sine",
          reverbSend: 0.25,
        });

        scheduleFmHorrorShriek({
          carrierFreq: Math.min(4800, freq * 1.25),
          endFreq: Math.min(5800, freq * 1.48),
          modRatio: 1.618,
          modDepth: 780,
          vibratoHz: 15,
          vibratoDepth: 120,
          offsetSec: 0.06,
          durationSec: 0.42,
          attackSec: 0.01,
          peakGain: second === 1 ? 0.42 : 0.28,
          reverbSend: 0.95,
        });
      }
    },
    [scheduleFmHorrorShriek, scheduleVoice, scheduleNoiseSweep]
  );

  /** Explosive Horror-Sci-Fi "GO!" Drop: Massive BRAAM + shattering high-frequency release */
  const playGo = useCallback(() => {
    // Massive earth-shaking horror BRAAM impact
    scheduleVoice({
      freq: 165,
      endFreq: 28,
      durationSec: 0.9,
      attackSec: 0.002,
      peakGain: 0.98,
      type: "sine",
      reverbSend: 0.25,
    });
    scheduleVoice({
      freq: 110,
      endFreq: 55,
      durationSec: 0.85,
      attackSec: 0.005,
      peakGain: 0.62,
      type: "sawtooth",
      filterType: "lowpass",
      filterFreq: 620,
      reverbSend: 0.55,
    });

    // Electrifying high-frequency metallic shatter + ascending power chord
    scheduleFmHorrorShriek({
      carrierFreq: 2093.0,
      endFreq: 4186.0,
      modRatio: 2.0,
      modDepth: 520,
      durationSec: 0.62,
      attackSec: 0.004,
      peakGain: 0.52,
      reverbSend: 0.9,
    });

    const chord = [
      { freq: 1046.5, offset: 0.0, dur: 0.78, gain: 0.45 },
      { freq: 1567.98, offset: 0.035, dur: 0.8, gain: 0.44 },
      { freq: 2093.0, offset: 0.07, dur: 0.85, gain: 0.46 },
      { freq: 3135.96, offset: 0.11, dur: 0.9, gain: 0.36 },
    ];
    for (const note of chord) {
      scheduleVoice({
        freq: note.freq,
        endFreq: note.freq * 1.02,
        offsetSec: note.offset,
        durationSec: note.dur,
        attackSec: 0.005,
        peakGain: note.gain,
        type: "sawtooth",
        filterType: "lowpass",
        filterFreq: 8400,
        reverbSend: 0.7,
      });
    }

    scheduleNoiseSweep({
      offsetSec: 0,
      durationSec: 0.68,
      startFreq: 1600,
      endFreq: 9000,
      q: 2.2,
      peakGain: 0.46,
      reverbSend: 0.8,
    });
  }, [scheduleFmHorrorShriek, scheduleVoice, scheduleNoiseSweep]);

  /** Eerie high-frequency horror milestone chimes (30m / 10m / 5m / 1m) */
  const playWarning = useCallback(
    (level: WarningLevel) => {
      if (level === "critical60") {
        scheduleFmHorrorShriek({
          carrierFreq: 2217.46,
          endFreq: 2637.02,
          modRatio: 1.4142,
          modDepth: 480,
          vibratoHz: 10,
          vibratoDepth: 60,
          durationSec: 0.55,
          peakGain: 0.56,
          reverbSend: 0.9,
        });
        scheduleVoice({ freq: 130, endFreq: 34, durationSec: 0.45, peakGain: 0.75, type: "sine" });
      } else if (level === "warn5") {
        scheduleFmHorrorShriek({
          carrierFreq: 1760.0,
          endFreq: 1975.53,
          modRatio: 1.4142,
          modDepth: 340,
          durationSec: 0.42,
          peakGain: 0.46,
          reverbSend: 0.8,
        });
        scheduleVoice({ freq: 105, endFreq: 38, durationSec: 0.3, peakGain: 0.55, type: "sine" });
      } else {
        scheduleVoice({ freq: 1318.51, offsetSec: 0, durationSec: 0.28, peakGain: 0.36, type: "triangle", reverbSend: 0.65 });
        scheduleVoice({ freq: 1864.66, offsetSec: 0.16, durationSec: 0.36, peakGain: 0.4, type: "triangle", reverbSend: 0.75 });
      }
    },
    [scheduleFmHorrorShriek, scheduleVoice]
  );

  /** Extreme high-frequency horror pulse for the Final 10 Seconds (1760 Hz -> 4186 Hz) */
  const playFinalTick = useCallback(
    (second: number) => {
      if (second <= 0) return;
      const freq = FINAL_FREQ_BY_SEC[second] ?? 1760.0;
      const intensity = Math.max(0, Math.min(1, (11 - second) / 10));
      const isFinalThree = second <= 3;

      scheduleFmHorrorShriek({
        carrierFreq: freq,
        endFreq: freq * (isFinalThree ? 1.16 : 1.07),
        modRatio: isFinalThree ? 2.73 : 1.4142,
        modDepth: 380 + intensity * 720,
        vibratoHz: isFinalThree ? 14 : 9,
        vibratoDepth: isFinalThree ? 110 : 50,
        durationSec: isFinalThree ? 0.46 : 0.3,
        attackSec: 0.003,
        peakGain: 0.6 + intensity * 0.22,
        reverbSend: 0.85,
      });

      scheduleVoice({
        freq: isFinalThree ? 152 : 118,
        endFreq: 28,
        durationSec: isFinalThree ? 0.4 : 0.26,
        attackSec: 0.002,
        peakGain: isFinalThree ? 0.92 : 0.65,
        type: "sine",
        reverbSend: 0.2,
      });

      scheduleNoiseSweep({
        offsetSec: 0,
        durationSec: isFinalThree ? 0.24 : 0.14,
        startFreq: 4000,
        endFreq: 9200,
        q: 5.0,
        peakGain: 0.38 + intensity * 0.16,
        reverbSend: 0.7,
      });

      if (isFinalThree) {
        scheduleVoice({
          freq: 108,
          endFreq: 26,
          offsetSec: 0.14,
          durationSec: 0.26,
          attackSec: 0.003,
          peakGain: 0.82,
          type: "sine",
        });
      }
    },
    [scheduleFmHorrorShriek, scheduleVoice, scheduleNoiseSweep]
  );

  /** Spine-chilling cinema horror BRAAM + haunting metal-shriek finale for TIME'S UP! */
  const playCompletion = useCallback(() => {
    // Thunderous horror BRAAM + grinding sub-saw
    scheduleVoice({
      freq: 155,
      endFreq: 26,
      durationSec: 1.65,
      attackSec: 0.003,
      peakGain: 1.0,
      type: "sine",
      reverbSend: 0.3,
    });
    scheduleVoice({
      freq: 92.5,
      endFreq: 58.27,
      durationSec: 1.7,
      attackSec: 0.008,
      peakGain: 0.72,
      type: "sawtooth",
      filterType: "lowpass",
      filterFreq: 680,
      reverbSend: 0.65,
    });

    // Descending FM horror shriek bells (B7 -> G7 -> D#7)
    scheduleFmHorrorShriek({
      carrierFreq: 3951.07,
      endFreq: 3520.0,
      modRatio: 2.73,
      modDepth: 850,
      vibratoHz: 11,
      vibratoDepth: 85,
      offsetSec: 0.0,
      durationSec: 0.45,
      peakGain: 0.56,
      reverbSend: 0.95,
    });
    scheduleFmHorrorShriek({
      carrierFreq: 3135.96,
      endFreq: 2793.83,
      modRatio: 1.4142,
      modDepth: 720,
      vibratoHz: 9,
      vibratoDepth: 70,
      offsetSec: 0.28,
      durationSec: 0.5,
      peakGain: 0.58,
      reverbSend: 0.95,
    });
    scheduleFmHorrorShriek({
      carrierFreq: 2489.02,
      endFreq: 1760.0,
      modRatio: 1.4142,
      modDepth: 900,
      vibratoHz: 8,
      vibratoDepth: 110,
      offsetSec: 0.56,
      durationSec: 1.45,
      peakGain: 0.62,
      reverbSend: 1.0,
    });

    // Massive dark shattering noise blast
    scheduleNoiseSweep({
      offsetSec: 0,
      durationSec: 0.85,
      startFreq: 6800,
      endFreq: 1100,
      q: 2.0,
      peakGain: 0.48,
      reverbSend: 0.9,
    });
  }, [scheduleFmHorrorShriek, scheduleVoice, scheduleNoiseSweep]);

  /** Previews the exact FM waterphone horror sting + dread bass boom */
  const playTestTone = useCallback(() => {
    void unlock().then((ok) => {
      if (!ok) return;
      scheduleFmHorrorShriek({
        carrierFreq: 2637.02,
        endFreq: 2959.96,
        modRatio: 2.73,
        modDepth: 680,
        vibratoHz: 11,
        vibratoDepth: 85,
        durationSec: 0.46,
        peakGain: 0.62,
        reverbSend: 0.9,
        forceWhenMuted: true,
      });
      scheduleVoice({
        freq: 138,
        endFreq: 28,
        durationSec: 0.36,
        peakGain: 0.85,
        type: "sine",
        reverbSend: 0.2,
        forceWhenMuted: true,
      });
      scheduleNoiseSweep({
        durationSec: 0.22,
        startFreq: 3800,
        endFreq: 8600,
        q: 5.0,
        peakGain: 0.38,
        reverbSend: 0.75,
        forceWhenMuted: true,
      });
    });
  }, [unlock, scheduleFmHorrorShriek, scheduleVoice, scheduleNoiseSweep]);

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
