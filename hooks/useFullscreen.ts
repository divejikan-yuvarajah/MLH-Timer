"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

export interface UseFullscreenReturn {
  isFullscreen: boolean;
  isSupported: boolean;
  notice: string | null;
  clearNotice: () => void;
  enterFullscreen: () => Promise<boolean>;
  exitFullscreen: () => Promise<void>;
  toggleFullscreen: () => Promise<void>;
}

const subscribeNoop = () => () => {};

function subscribeFullscreen(callback: () => void): () => void {
  if (typeof document === "undefined") return () => {};
  document.addEventListener("fullscreenchange", callback);
  return () => document.removeEventListener("fullscreenchange", callback);
}

function getFullscreenSnapshot(): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(document.fullscreenElement);
}

function getFullscreenSupportedSnapshot(): boolean {
  if (typeof document === "undefined") return true;
  return Boolean(
    document.fullscreenEnabled &&
      typeof document.documentElement?.requestFullscreen === "function"
  );
}

export function useFullscreen(): UseFullscreenReturn {
  const isFullscreen = useSyncExternalStore(
    subscribeFullscreen,
    getFullscreenSnapshot,
    () => false
  );
  const isSupported = useSyncExternalStore(
    subscribeNoop,
    getFullscreenSupportedSnapshot,
    () => true
  );
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleError = () => {
      setNotice(
        "Fullscreen request was blocked by the browser. Timer continues normally in viewport mode."
      );
    };
    document.addEventListener("fullscreenerror", handleError);
    return () => document.removeEventListener("fullscreenerror", handleError);
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  const enterFullscreen = useCallback(async (): Promise<boolean> => {
    if (typeof document === "undefined") return false;
    if (document.fullscreenElement) return true;
    if (
      !document.fullscreenEnabled ||
      typeof document.documentElement?.requestFullscreen !== "function"
    ) {
      setNotice(
        "Fullscreen API is not supported in this browser. Use F11 or browser view controls instead."
      );
      return false;
    }

    try {
      await document.documentElement.requestFullscreen();
      setNotice(null);
      return true;
    } catch {
      setNotice(
        "Fullscreen could not be activated. Timer remains fully operational in standard viewport mode."
      );
      return false;
    }
  }, []);

  const exitFullscreen = useCallback(async (): Promise<void> => {
    if (typeof document === "undefined" || !document.fullscreenElement) return;
    try {
      await document.exitFullscreen();
    } catch {
      // ignore exit failure
    }
  }, []);

  const toggleFullscreen = useCallback(async (): Promise<void> => {
    if (typeof document !== "undefined" && document.fullscreenElement) {
      await exitFullscreen();
    } else {
      await enterFullscreen();
    }
  }, [enterFullscreen, exitFullscreen]);

  return {
    isFullscreen,
    isSupported,
    notice,
    clearNotice,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
  };
}
