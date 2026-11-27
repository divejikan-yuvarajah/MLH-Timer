"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface SubmissionQrProps {
  url: string;
}

export function SubmissionQr({ url }: SubmissionQrProps) {
  const [qrState, setQrState] = useState<{
    forUrl: string;
    dataUrl: string | null;
    failed: boolean;
  }>({ forUrl: "", dataUrl: null, failed: false });

  const trimmed = url.trim();

  useEffect(() => {
    if (!trimmed) return;

    let cancelled = false;
    QRCode.toDataURL(trimmed, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#03091F",
        light: "#FFFFFF",
      },
    })
      .then((generated) => {
        if (!cancelled) {
          setQrState({ forUrl: trimmed, dataUrl: generated, failed: false });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrState({ forUrl: trimmed, dataUrl: null, failed: true });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [trimmed]);

  if (!trimmed) return null;

  const dataUrl = qrState.forUrl === trimmed ? qrState.dataUrl : null;
  const failed = qrState.forUrl === trimmed ? qrState.failed : false;

  return (
    <div className="mlh-panel flex flex-col items-center gap-2.5 rounded-xl p-4 sm:flex-row sm:gap-5 sm:p-5">
      {dataUrl && !failed ? (
        <div className="shrink-0 rounded-lg bg-white p-2 shadow-md">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={dataUrl}
            alt={`QR code for project submission at ${trimmed}`}
            width={148}
            height={148}
            className="block h-[clamp(7rem,14vh,9.5rem)] w-[clamp(7rem,14vh,9.5rem)]"
          />
        </div>
      ) : null}

      <div className="max-w-xs text-center sm:text-left">
        <p className="font-display m-0 text-xs font-bold tracking-[0.2em] uppercase text-[#00C9EF]">
          Project Submission Link
        </p>
        <p className="mt-1 break-all font-mono text-xs text-white/90 sm:text-sm">
          {trimmed}
        </p>
        <p className="mt-1.5 text-xs text-[#8498B8]">
          Scan the QR code to submit your project before judging begins.
        </p>
      </div>
    </div>
  );
}
