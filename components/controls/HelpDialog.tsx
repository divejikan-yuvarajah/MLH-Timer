"use client";

import type { WakeLockStatus } from "@/hooks/useWakeLock";
import { NativeModal } from "./NativeModal";

interface HelpDialogProps {
  open: boolean;
  wakeLockStatus: WakeLockStatus;
  onClose: () => void;
}

const SHORTCUTS = [
  { key: "Space", action: "Pause or resume the active countdown" },
  { key: "F", action: "Toggle fullscreen presentation mode" },
  { key: "R", action: "Open reset session confirmation" },
  { key: "M", action: "Mute or unmute Web Audio cues" },
  { key: "E", action: "Open session settings / duration editor" },
  { key: "Escape", action: "Close open dialog (or exit browser fullscreen)" },
] as const;

export function HelpDialog({ open, wakeLockStatus, onClose }: HelpDialogProps) {
  return (
    <NativeModal
      open={open}
      title="Shortcuts & Organiser Notes"
      closedBy="any"
      onClose={onClose}
    >
      <div className="flex flex-col gap-5 text-sm text-[#D8E3F6]">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only-util">Keyboard shortcuts</caption>
          <thead>
            <tr className="border-b border-white/15 text-xs tracking-wider uppercase text-[#8498B8]">
              <th scope="col" className="py-2 pr-4 font-semibold">
                Key
              </th>
              <th scope="col" className="py-2 font-semibold">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {SHORTCUTS.map((item) => (
              <tr key={item.key} className="border-b border-white/8">
                <td className="py-2.5 pr-4">
                  <kbd className="font-timer inline-block rounded border border-[#00C9EF]/45 bg-[#03091F] px-2 py-0.5 text-xs font-bold text-[#00C9EF]">
                    {item.key}
                  </kbd>
                </td>
                <td className="py-2.5 text-white/90">{item.action}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#03091F]/70 p-3.5 text-xs leading-relaxed text-[#9DB1D1]">
          <p className="m-0">
            <strong className="text-white">Screen Wake Lock:</strong>{" "}
            {wakeLockStatus === "active"
              ? "Active — browser is requesting the display stay awake while running."
              : wakeLockStatus === "unsupported" || wakeLockStatus === "denied"
                ? "Unavailable or denied in this browser. Disable automatic sleep/screensaver in your OS power settings before the hackathon starts."
                : "Will engage automatically once the timer is running."}
          </p>
          <p className="m-0">
            <strong className="text-white">Persistence &amp; Offline Note:</strong>{" "}
            Session recovery is stored locally in this browser (no cross-device sync). Manual system clock changes can affect wall-clock recovery across page reloads.
          </p>
          <p className="m-0">
            <strong className="text-white">Time Adjustments:</strong>{" "}
            ±1 min and ±5 min controls are enabled while competition time is running or paused (disabled during the 10-second launch sequence).
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg bg-[#00C9EF] px-5 py-2 text-sm font-bold text-[#03091F] hover:brightness-110"
          >
            Done
          </button>
        </div>
      </div>
    </NativeModal>
  );
}
