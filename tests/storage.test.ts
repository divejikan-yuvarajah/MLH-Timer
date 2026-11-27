import { describe, expect, it } from "vitest";
import { EVENT_CONFIG } from "@/config/event";
import {
  loadPersistedSession,
  savePersistedSession,
  validatePersistedSession,
} from "@/lib/storage/sessionStorage";
import {
  createInitialTimerState,
  timerReducer,
  toPersistedSessionRecord,
} from "@/lib/timer/reducer";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

describe("Persisted session storage & validation", () => {
  it("round-trips a valid active session cleanly", () => {
    const storage = createMemoryStorage();
    const t0 = 1_700_000_000_000;
    let state = createInitialTimerState({
      configuredDurationMs: 2 * 3600_000,
      prestartDurationMs: 10_000,
      customTitle: "SEUSL FINALS",
      submissionUrl: "https://example.com/submit",
    });
    state = timerReducer(state, {
      type: "START_SESSION",
      nowMs: t0,
      sessionId: "abc-123",
    });

    const record = toPersistedSessionRecord(state, t0);
    const saveRes = savePersistedSession(record, storage);
    expect(saveRes.ok).toBe(true);

    const loadRes = loadPersistedSession(storage);
    expect(loadRes.ok).toBe(true);
    expect(loadRes.corrupted).toBe(false);
    expect(loadRes.data?.sessionId).toBe("abc-123");
    expect(loadRes.data?.settings.customTitle).toBe("SEUSL FINALS");
    expect(loadRes.data?.settings.submissionUrl).toBe("https://example.com/submit");
  });

  it("handles corrupted JSON gracefully and clears bad entry", () => {
    const storage = createMemoryStorage();
    storage.setItem(EVENT_CONFIG.storageKey, "{not valid json");

    const loadRes = loadPersistedSession(storage);
    expect(loadRes.ok).toBe(false);
    expect(loadRes.corrupted).toBe(true);
    expect(loadRes.data).toBeNull();
    expect(storage.getItem(EVENT_CONFIG.storageKey)).toBeNull();
  });

  it("rejects mismatched schema version or inconsistent phase timestamps", () => {
    const base = toPersistedSessionRecord(createInitialTimerState(), Date.now());
    expect(validatePersistedSession({ ...base, schemaVersion: 99 })).toBeNull();
    expect(
      validatePersistedSession({ ...base, phase: "running", endAtMs: null })
    ).toBeNull();
    expect(
      validatePersistedSession({ ...base, phase: "paused", pausedFrom: null })
    ).toBeNull();
    expect(
      validatePersistedSession({
        ...base,
        settings: { ...base.settings, submissionUrl: "javascript:alert(1)" },
      })
    ).toBeNull();
    expect(
      validatePersistedSession({
        ...base,
        settings: { ...base.settings, soundVolume: 1.5 },
      })
    ).toBeNull();

    // Backward-compatible: records without soundVolume default safely to defaultSoundVolume
    const legacySettings = { ...base.settings } as Record<string, unknown>;
    delete legacySettings.soundVolume;
    const migrated = validatePersistedSession({
      ...base,
      settings: legacySettings,
    });
    expect(migrated?.settings.soundVolume).toBe(EVENT_CONFIG.defaultSoundVolume);
  });

  it("handles unavailable or quota-throwing storage without throwing", () => {
    const failingStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {
        throw new Error("SecurityError");
      },
    };

    const loadRes = loadPersistedSession(failingStorage);
    expect(loadRes.ok).toBe(false);
    expect(loadRes.storageUnavailable).toBe(true);

    const record = toPersistedSessionRecord(createInitialTimerState(), Date.now());
    const saveRes = savePersistedSession(record, failingStorage);
    expect(saveRes.ok).toBe(false);
    expect(saveRes.storageUnavailable).toBe(true);
  });
});
