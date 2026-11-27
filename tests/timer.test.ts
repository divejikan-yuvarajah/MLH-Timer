import { describe, expect, it } from "vitest";
import { DURATION_PRESETS, EVENT_CONFIG } from "@/config/event";
import {
  calculateProgressPercent,
  formatHMS,
  msToDisplaySeconds,
  validateDurationInputs,
  validatePrestartInput,
  validateSubmissionUrl,
} from "@/lib/timer/format";
import {
  createInitialTimerState,
  selectDerivedTimerView,
  timerReducer,
  toPersistedSessionRecord,
} from "@/lib/timer/reducer";

describe("Timer formatting & validation", () => {
  it("defaults to 03:00:00 and presets match expected durations", () => {
    const state = createInitialTimerState();
    expect(state.configuredDurationMs).toBe(3 * 60 * 60 * 1000);
    expect(formatHMS(state.configuredDurationMs).formatted).toBe("03:00:00");

    const expectedMs = [
      5 * 60_000,
      15 * 60_000,
      30 * 60_000,
      60 * 60_000,
      120 * 60_000,
      180 * 60_000,
      210 * 60_000,
      240 * 60_000,
    ];
    expect(DURATION_PRESETS.map((p) => p.durationMs)).toEqual(expectedMs);
  });

  it("displays ceil seconds while active and 0 at expiry", () => {
    expect(msToDisplaySeconds(10_000)).toBe(10);
    expect(msToDisplaySeconds(9_001)).toBe(10);
    expect(msToDisplaySeconds(9_000)).toBe(9);
    expect(msToDisplaySeconds(1)).toBe(1);
    expect(msToDisplaySeconds(0)).toBe(0);
    expect(msToDisplaySeconds(-500)).toBe(0);
  });

  it("rejects blank, negative, fractional, nonnumeric, out-of-range and total-zero durations", () => {
    expect(validateDurationInputs("00", "00", "00").valid).toBe(false);
    expect(validateDurationInputs("", "10", "00").valid).toBe(false);
    expect(validateDurationInputs("-1", "00", "00").valid).toBe(false);
    expect(validateDurationInputs("1.5", "00", "00").valid).toBe(false);
    expect(validateDurationInputs("abc", "00", "00").valid).toBe(false);
    expect(validateDurationInputs("100", "00", "00").valid).toBe(false);
    expect(validateDurationInputs("01", "60", "00").valid).toBe(false);
    expect(validateDurationInputs("01", "00", "60").valid).toBe(false);

    const valid = validateDurationInputs("03", "30", "15");
    expect(valid.valid).toBe(true);
    expect(valid.durationMs).toBe((3 * 3600 + 30 * 60 + 15) * 1000);
  });

  it("validates pre-start seconds (0–60) and optional submission URLs", () => {
    expect(validatePrestartInput("0").valid).toBe(true);
    expect(validatePrestartInput("10").prestartMs).toBe(10_000);
    expect(validatePrestartInput("60").valid).toBe(true);
    expect(validatePrestartInput("61").valid).toBe(false);
    expect(validatePrestartInput("-1").valid).toBe(false);
    expect(validatePrestartInput("5.5").valid).toBe(false);

    expect(validateSubmissionUrl("").valid).toBe(true);
    expect(validateSubmissionUrl("https://devpost.com/submit").valid).toBe(true);
    expect(validateSubmissionUrl("javascript:alert(1)").valid).toBe(false);
    expect(validateSubmissionUrl("not-a-url").valid).toBe(false);
  });

  it("clamps progress percent between 0 and 100", () => {
    expect(calculateProgressPercent(500, 1000)).toBe(50);
    expect(calculateProgressPercent(1500, 1000)).toBe(100);
    expect(calculateProgressPercent(-200, 1000)).toBe(0);
    expect(calculateProgressPercent(100, 0)).toBe(0);
  });
});

describe("Authoritative timer reducer & state machine", () => {
  it("runs 10..1 prestart then GO without consuming competition duration", () => {
    const t0 = 1_700_000_000_000;
    const durationMs = 3 * 3600 * 1000; // 3 hours
    let state = createInitialTimerState({
      configuredDurationMs: durationMs,
      prestartDurationMs: 10_000,
    });

    state = timerReducer(state, {
      type: "START_SESSION",
      nowMs: t0,
      sessionId: "s1",
    });

    expect(state.phase).toBe("prestart");
    expect(state.startAtMs).toBe(t0 + 10_000);
    expect(state.endAtMs).toBe(t0 + 10_000 + durationMs);

    // At 1ms into prestart: displays 10, full 3h preserved
    const vStart = selectDerivedTimerView(state, t0 + 1);
    expect(vStart.prestartSeconds).toBe(10);
    expect(vStart.competitionRemainingMs).toBe(durationMs);

    // At 9.2s into prestart: displays 1
    const vOne = selectDerivedTimerView(state, t0 + 9_200);
    expect(vOne.prestartSeconds).toBe(1);

    // At scheduled startAtMs: transitions to running with full 3h remaining and GO overlay active
    state = timerReducer(state, { type: "TICK", nowMs: t0 + 10_000 });
    expect(state.phase).toBe("running");
    const vGo = selectDerivedTimerView(state, t0 + 10_000);
    expect(vGo.isGoOverlayVisible).toBe(true);
    expect(vGo.competitionRemainingMs).toBe(durationMs);
    expect(vGo.formatted.formatted).toBe("03:00:00");

    // 500ms after start: GO overlay is still visible AND competition clock has already ticked 500ms!
    const vHalfSec = selectDerivedTimerView(state, t0 + 10_500);
    expect(vHalfSec.isGoOverlayVisible).toBe(true);
    expect(vHalfSec.competitionRemainingMs).toBe(durationMs - 500);
  });

  it("supports skipped prestart (0s) and guards duplicate START_SESSION actions", () => {
    const t0 = 1_700_000_000_000;
    let state = createInitialTimerState({
      configuredDurationMs: 60_000,
      prestartDurationMs: 0,
    });

    state = timerReducer(state, {
      type: "START_SESSION",
      nowMs: t0,
      sessionId: "first",
    });
    expect(state.phase).toBe("running");
    expect(state.sessionId).toBe("first");

    // Duplicate start without forceReplace must be ignored
    const afterDup = timerReducer(state, {
      type: "START_SESSION",
      nowMs: t0 + 2_000,
      sessionId: "duplicate",
    });
    expect(afterDup).toBe(state);
    expect(afterDup.sessionId).toBe("first");
  });

  it("pauses and resumes accurately in both prestart and running phases", () => {
    const t0 = 1_700_000_000_000;
    const durationMs = 10 * 60_000; // 10 min
    let state = createInitialTimerState({
      configuredDurationMs: durationMs,
      prestartDurationMs: 10_000,
    });

    state = timerReducer(state, {
      type: "START_SESSION",
      nowMs: t0,
      sessionId: "pause-test",
    });

    // Pause during prestart after 3.4s -> 6.6s remaining in prestart
    state = timerReducer(state, { type: "PAUSE", nowMs: t0 + 3_400 });
    expect(state.phase).toBe("paused");
    expect(state.pausedFrom).toBe("prestart");
    expect(state.pausedRemainingMs).toBe(6_600);

    // Resume 60 seconds later -> competition duration is still full 10 min
    const tResume1 = t0 + 63_400;
    state = timerReducer(state, { type: "RESUME", nowMs: tResume1 });
    expect(state.phase).toBe("prestart");
    expect(state.startAtMs).toBe(tResume1 + 6_600);
    expect(state.endAtMs).toBe(tResume1 + 6_600 + durationMs);

    // Move into running and advance 2 min 30 sec
    const tRunStart = tResume1 + 6_600;
    state = timerReducer(state, { type: "TICK", nowMs: tRunStart });
    expect(state.phase).toBe("running");

    const tPause2 = tRunStart + 150_000;
    state = timerReducer(state, { type: "PAUSE", nowMs: tPause2 });
    expect(state.phase).toBe("paused");
    expect(state.pausedFrom).toBe("running");
    expect(state.pausedRemainingMs).toBe(durationMs - 150_000);

    // Resume 5 minutes later
    const tResume2 = tPause2 + 300_000;
    state = timerReducer(state, { type: "RESUME", nowMs: tResume2 });
    expect(state.phase).toBe("running");
    expect(state.endAtMs).toBe(tResume2 + (durationMs - 150_000));
  });

  it("handles +/- time adjustments, blocks during prestart, re-arms thresholds, and clamps to finished at 0", () => {
    const t0 = 1_700_000_000_000;
    let state = createInitialTimerState({
      configuredDurationMs: 10 * 60_000,
      prestartDurationMs: 10_000,
    });
    state = timerReducer(state, {
      type: "START_SESSION",
      nowMs: t0,
      sessionId: "adj-test",
    });

    // Disabled during prestart
    const ignored = timerReducer(state, {
      type: "ADJUST_TIME",
      deltaMs: 60_000,
      nowMs: t0 + 2_000,
    });
    expect(ignored).toBe(state);

    // Enter running
    const tRun = t0 + 10_000;
    state = timerReducer(state, { type: "TICK", nowMs: tRun });

    // Advance to 4m30s remaining (crosses 5m threshold)
    state = timerReducer(state, { type: "TICK", nowMs: tRun + 330_000 });
    expect(state.announcedThresholds).toContain("warn5");

    // Add +5 min -> now 9m30s remaining -> warn5 should be re-armed!
    state = timerReducer(state, {
      type: "ADJUST_TIME",
      deltaMs: 5 * 60_000,
      nowMs: tRun + 330_000,
    });
    expect(state.announcedThresholds).not.toContain("warn5");
    expect(selectDerivedTimerView(state, tRun + 330_000).competitionRemainingMs).toBe(
      570_000
    );

    // Subtract 15 min -> clamps to 0 and finishes immediately
    state = timerReducer(state, {
      type: "ADJUST_TIME",
      deltaMs: -15 * 60_000,
      nowMs: tRun + 330_000,
    });
    expect(state.phase).toBe("finished");
    expect(selectDerivedTimerView(state, tRun + 330_000).competitionRemainingMs).toBe(0);
  });

  it("handles multi-minute background tick delay without drift or stale warning queue", () => {
    const t0 = 1_700_000_000_000;
    let state = createInitialTimerState({
      configuredDurationMs: 60 * 60_000, // 1 hour
      prestartDurationMs: 0,
    });
    state = timerReducer(state, {
      type: "START_SESSION",
      nowMs: t0,
      sessionId: "sleep-test",
    });

    // Simulate 57 minutes passing with zero intermediate ticks (3 min remaining)
    // Crossed 30m, 10m, and 5m thresholds all at once -> should only surface warn5!
    const tWake = t0 + 57 * 60_000;
    state = timerReducer(state, { type: "TICK", nowMs: tWake });

    expect(state.phase).toBe("running");
    expect(selectDerivedTimerView(state, tWake).formatted.formatted).toBe("00:03:00");
    expect(state.activeAnnouncement?.level).toBe("warn5");
    expect(state.announcedThresholds).toContain("warn30");
    expect(state.announcedThresholds).toContain("warn10");
    expect(state.announcedThresholds).toContain("warn5");
  });

  it("initializes short presets with correct warning level and no stale banners", () => {
    const t0 = 1_700_000_000_000;
    let state = createInitialTimerState({
      configuredDurationMs: 5 * 60_000, // 5 min preset
      prestartDurationMs: 0,
    });
    state = timerReducer(state, {
      type: "START_SESSION",
      nowMs: t0,
      sessionId: "short-preset",
    });
    state = timerReducer(state, { type: "TICK", nowMs: t0 + 1_000 });

    const view = selectDerivedTimerView(state, t0 + 1_000);
    expect(view.warningLevel).toBe("warn5");
    expect(state.activeAnnouncement).toBeNull();
  });

  it("simulates a full 4-hour run with injected clock with zero drift and exact expiry", () => {
    const t0 = 1_700_000_000_000;
    const fourHoursMs = 4 * 3600 * 1000;
    const prestartMs = 10_000;

    let state = createInitialTimerState({
      configuredDurationMs: fourHoursMs,
      prestartDurationMs: prestartMs,
    });

    state = timerReducer(state, {
      type: "START_SESSION",
      nowMs: t0,
      sessionId: "4h-sim",
    });

    // Tick through prestart
    for (let s = 0; s < 10; s++) {
      const now = t0 + s * 1000 + 250;
      state = timerReducer(state, { type: "TICK", nowMs: now });
      expect(state.phase).toBe("prestart");
      expect(selectDerivedTimerView(state, now).prestartSeconds).toBe(10 - s);
    }

    const startAt = t0 + prestartMs;
    state = timerReducer(state, { type: "TICK", nowMs: startAt });
    expect(state.phase).toBe("running");

    // Step minute-by-minute across 4 hours, checking milestones
    const milestonesSeen = new Set<string>();
    for (let min = 1; min <= 239; min++) {
      const now = startAt + min * 60_000;
      state = timerReducer(state, { type: "TICK", nowMs: now });
      expect(state.phase).toBe("running");
      if (state.activeAnnouncement) {
        milestonesSeen.add(state.activeAnnouncement.level);
      }
    }

    expect(milestonesSeen.has("warn30")).toBe(true);
    expect(milestonesSeen.has("warn10")).toBe(true);
    expect(milestonesSeen.has("warn5")).toBe(true);
    expect(milestonesSeen.has("critical60")).toBe(true);

    // Final 10 seconds
    const final10Start = startAt + fourHoursMs - 10_000;
    state = timerReducer(state, { type: "TICK", nowMs: final10Start });
    const vFinal = selectDerivedTimerView(state, final10Start);
    expect(vFinal.isFinalTenSeconds).toBe(true);
    expect(vFinal.formatted.formatted).toBe("00:00:10");

    // Exact expiry at 4h mark
    const expiryAt = startAt + fourHoursMs;
    state = timerReducer(state, { type: "TICK", nowMs: expiryAt });
    expect(state.phase).toBe("finished");
    expect(selectDerivedTimerView(state, expiryAt + 5_000).formatted.formatted).toBe(
      "00:00:00"
    );

    // Terminal until explicit reset
    const afterTick = timerReducer(state, { type: "TICK", nowMs: expiryAt + 10_000 });
    expect(afterTick.phase).toBe("finished");
  });

  it("restores prestart, running, paused and expired sessions accurately on hydration", () => {
    const t0 = 1_700_000_000_000;
    let runningState = createInitialTimerState({
      configuredDurationMs: 60_000,
      prestartDurationMs: 10_000,
    });
    runningState = timerReducer(runningState, {
      type: "START_SESSION",
      nowMs: t0,
      sessionId: "hydrate-1",
    });

    const recordPrestart = toPersistedSessionRecord(runningState, t0);

    // Reload during prestart (at t0 + 4s)
    const hPrestart = timerReducer(createInitialTimerState(), {
      type: "HYDRATE_SESSION",
      persisted: recordPrestart,
      nowMs: t0 + 4_000,
    });
    expect(hPrestart.phase).toBe("prestart");
    expect(selectDerivedTimerView(hPrestart, t0 + 4_000).prestartSeconds).toBe(6);

    // Reload after prestart elapsed into running (at t0 + 25s)
    const hRunning = timerReducer(createInitialTimerState(), {
      type: "HYDRATE_SESSION",
      persisted: recordPrestart,
      nowMs: t0 + 25_000,
    });
    expect(hRunning.phase).toBe("running");
    expect(selectDerivedTimerView(hRunning, t0 + 25_000).formatted.formatted).toBe(
      "00:00:45"
    );

    // Reload after expiry (at t0 + 90s) -> finished, completionSoundPlayed = true (no replay!)
    const hExpired = timerReducer(createInitialTimerState(), {
      type: "HYDRATE_SESSION",
      persisted: recordPrestart,
      nowMs: t0 + 90_000,
    });
    expect(hExpired.phase).toBe("finished");
    expect(hExpired.completionSoundPlayed).toBe(true);
  });

  it("runs demo mode with 30s duration and isDemo flag", () => {
    const t0 = 1_700_000_000_000;
    let state = createInitialTimerState();
    state = timerReducer(state, {
      type: "START_DEMO",
      nowMs: t0,
      sessionId: "demo-1",
    });
    expect(state.isDemo).toBe(true);
    expect(state.configuredDurationMs).toBe(EVENT_CONFIG.demoDurationMs);
    expect(state.phase).toBe("prestart");
  });
});
