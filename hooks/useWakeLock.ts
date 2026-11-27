"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export type WakeLockStatus = "idle" | "active" | "unsupported" | "denied";

const subscribeNoop = () => () => {};

export function useWakeLock(shouldKeepAwake: boolean): WakeLockStatus {
  const supported = useSyncExternalStore(
    subscribeNoop,
    () => typeof navigator !== "undefined" && "wakeLock" in navigator,
    () => true
  );

  const [runtimeStatus, setRuntimeStatus] = useState<"idle" | "active" | "denied">(
    "idle"
  );
  const sentinelRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    if (!supported) return;

    let cancelled = false;

    const releaseLock = async () => {
      const sentinel = sentinelRef.current;
      sentinelRef.current = null;
      if (sentinel) {
        try {
          await sentinel.release();
        } catch {
          // ignore
        }
      }
      if (!cancelled) {
        setRuntimeStatus("idle");
      }
    };

    const requestLock = async () => {
      if (
        cancelled ||
        !shouldKeepAwake ||
        typeof document === "undefined" ||
        document.visibilityState !== "visible"
      ) {
        return;
      }
      if (sentinelRef.current && !sentinelRef.current.released) {
        setRuntimeStatus("active");
        return;
      }
      try {
        const sentinel = await navigator.wakeLock.request("screen");
        if (cancelled) {
          await sentinel.release().catch(() => {});
          return;
        }
        sentinelRef.current = sentinel;
        setRuntimeStatus("active");
        sentinel.addEventListener("release", () => {
          if (sentinelRef.current === sentinel) {
            sentinelRef.current = null;
          }
          if (!cancelled) {
            setRuntimeStatus("idle");
          }
        });
      } catch {
        if (!cancelled) {
          setRuntimeStatus("denied");
        }
      }
    };

    if (shouldKeepAwake) {
      void requestLock();
    } else {
      void releaseLock();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && shouldKeepAwake) {
        void requestLock();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      void releaseLock();
    };
  }, [supported, shouldKeepAwake]);

  return supported ? runtimeStatus : "unsupported";
}
