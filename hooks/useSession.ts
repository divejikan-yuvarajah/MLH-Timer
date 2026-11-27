"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EVENT_CONFIG } from "@/config/event";

type TabSyncMessage =
  | { type: "CLAIM_CONTROL"; tabId: string; activeSession: boolean }
  | { type: "PING"; tabId: string }
  | { type: "PONG"; tabId: string; isController: boolean; activeSession: boolean }
  | { type: "STATE_UPDATED"; tabId: string };

export interface UseSessionControllerReturn {
  tabId: string;
  isSecondaryTab: boolean;
  takeOverControl: () => void;
  notifyStateUpdated: () => void;
}

function generateTabId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `tab-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useSessionController(
  hasActiveLiveSession: boolean,
  onExternalStateUpdate: () => void
): UseSessionControllerReturn {
  const [tabId] = useState<string>(generateTabId);
  const [isSecondaryTab, setIsSecondaryTab] = useState(false);

  const isSecondaryRef = useRef(false);
  const activeSessionRef = useRef(hasActiveLiveSession);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const onExternalRef = useRef(onExternalStateUpdate);

  useEffect(() => {
    isSecondaryRef.current = isSecondaryTab;
  }, [isSecondaryTab]);

  useEffect(() => {
    activeSessionRef.current = hasActiveLiveSession;
  }, [hasActiveLiveSession]);

  useEffect(() => {
    onExternalRef.current = onExternalStateUpdate;
  }, [onExternalStateUpdate]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (typeof BroadcastChannel !== "undefined") {
      try {
        const channel = new BroadcastChannel(EVENT_CONFIG.syncChannelName);
        channelRef.current = channel;

        channel.onmessage = (event: MessageEvent<TabSyncMessage>) => {
          const msg = event.data;
          if (!msg || msg.tabId === tabId) return;

          if (msg.type === "PING") {
            if (!isSecondaryRef.current) {
              channel.postMessage({
                type: "PONG",
                tabId,
                isController: true,
                activeSession: activeSessionRef.current,
              } satisfies TabSyncMessage);
            }
          } else if (msg.type === "PONG") {
            if (msg.isController && msg.activeSession) {
              setIsSecondaryTab(true);
            }
          } else if (msg.type === "CLAIM_CONTROL") {
            setIsSecondaryTab(true);
          } else if (msg.type === "STATE_UPDATED") {
            if (isSecondaryRef.current) {
              onExternalRef.current();
            }
          }
        };

        channel.postMessage({ type: "PING", tabId } satisfies TabSyncMessage);
      } catch {
        // BroadcastChannel blocked or unavailable; fallback to storage events below
      }
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === EVENT_CONFIG.storageKey && isSecondaryRef.current) {
        onExternalRef.current();
      }
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
      if (channelRef.current) {
        channelRef.current.close();
        channelRef.current = null;
      }
    };
  }, [tabId]);

  const takeOverControl = useCallback(() => {
    setIsSecondaryTab(false);
    isSecondaryRef.current = false;
    try {
      channelRef.current?.postMessage({
        type: "CLAIM_CONTROL",
        tabId,
        activeSession: activeSessionRef.current,
      } satisfies TabSyncMessage);
    } catch {
      // ignore
    }
    onExternalRef.current();
  }, [tabId]);

  const notifyStateUpdated = useCallback(() => {
    if (isSecondaryRef.current) return;
    try {
      channelRef.current?.postMessage({
        type: "STATE_UPDATED",
        tabId,
      } satisfies TabSyncMessage);
    } catch {
      // ignore
    }
  }, [tabId]);

  return {
    tabId,
    isSecondaryTab,
    takeOverControl,
    notifyStateUpdated,
  };
}
