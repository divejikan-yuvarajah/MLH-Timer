"use client";

import { AlertTriangle } from "lucide-react";
import { NativeModal } from "./NativeModal";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "danger" | "warning";
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "danger",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const confirmClasses =
    tone === "danger"
      ? "bg-[#FF1035] text-white hover:bg-[#E00B2E]"
      : "bg-[#FFDF00] text-[#03091F] hover:bg-[#EBD000]";

  return (
    <NativeModal open={open} title={title} closedBy="closerequest" onClose={onCancel}>
      <div className="flex flex-col gap-5">
        <div className="flex items-start gap-3">
          <span
            className={`mt-0.5 shrink-0 ${
              tone === "danger" ? "text-[#FF1035]" : "text-[#FFDF00]"
            }`}
            aria-hidden="true"
          >
            <AlertTriangle className="h-5 w-5" />
          </span>
          <p className="m-0 text-sm leading-relaxed text-[#D8E3F6] sm:text-base">
            {message}
          </p>
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 pt-1">
          {/* Safe action receives initial autofocus per dialog accessibility best practices */}
          <button
            type="button"
            autoFocus={open}
            onClick={onCancel}
            className="min-h-[46px] rounded-lg border border-white/20 bg-[#06164A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:border-[#00C9EF]/60 hover:bg-[#0B226B]"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            onClick={() => {
              onConfirm();
            }}
            className={`min-h-[46px] rounded-lg px-4 py-2 text-sm font-bold tracking-wide uppercase transition-colors ${confirmClasses}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </NativeModal>
  );
}
