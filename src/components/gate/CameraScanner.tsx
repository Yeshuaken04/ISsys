"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Loader2 } from "lucide-react";

/**
 * Camera barcode / QR reader using the browser's native BarcodeDetector
 * (Chrome, Edge, Android). Handles permission denial, missing cameras and
 * unplugged devices; repeated reads of the same code are throttled so one
 * badge held in front of the lens counts once.
 */

interface DetectorLike {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
type DetectorCtor = new (opts?: { formats?: string[] }) => DetectorLike;

const FORMATS = ["qr_code", "code_128", "code_39", "ean_13", "codabar", "itf", "data_matrix"];

export default function CameraScanner({
  onRead,
  disabled,
}: {
  onRead: (value: string) => void;
  disabled?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const loopRef = useRef<number | null>(null);
  const lastRef = useRef<{ value: string; at: number }>({ value: "", at: 0 });
  const [state, setState] = useState<"off" | "starting" | "on" | "error">("off");
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState<string>("");

  const supported =
    typeof window !== "undefined" && "BarcodeDetector" in window && !!navigator.mediaDevices?.getUserMedia;

  const stop = useCallback(() => {
    if (loopRef.current) window.clearTimeout(loopRef.current);
    loopRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setState("off");
  }, []);

  const start = useCallback(async () => {
    if (!supported) return;
    setError(null);
    setState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      setState("on");
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices(list.filter((d) => d.kind === "videoinput"));
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        setError("The camera was disconnected.");
        stop();
      });

      const Ctor = (window as unknown as { BarcodeDetector: DetectorCtor }).BarcodeDetector;
      const detector = new Ctor({ formats: FORMATS });
      const tick = async () => {
        if (!streamRef.current || !videoRef.current) return;
        try {
          if (videoRef.current.readyState >= 2) {
            const codes = await detector.detect(videoRef.current);
            const value = codes[0]?.rawValue?.trim();
            const now = Date.now();
            if (value && (value !== lastRef.current.value || now - lastRef.current.at > 4000)) {
              lastRef.current = { value, at: now };
              onRead(value);
            }
          }
        } catch {
          /* frame not ready */
        }
        loopRef.current = window.setTimeout(tick, 250);
      };
      void tick();
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      setError(
        name === "NotAllowedError"
          ? "Camera permission was refused. Allow camera access for this site in the browser's address bar, then try again."
          : name === "NotFoundError" || name === "OverconstrainedError"
            ? "No camera was found. Plug one in or choose another camera."
            : "The camera couldn't start. Close other apps that use it and try again.",
      );
      stop();
      setState("error");
    }
  }, [deviceId, onRead, stop, supported]);

  useEffect(() => stop, [stop]);

  if (!supported) {
    return (
      <p className="rounded-md border border-dashed border-[var(--hairline-strong)] p-3 text-[13px] text-[var(--fg-muted)]">
        This browser can&apos;t read barcodes from a camera. Use Chrome or Edge, or a USB scanner.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative overflow-hidden rounded-md bg-[#14212B]" style={{ aspectRatio: "16 / 9" }}>
        <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
        {state !== "on" ? (
          <div className="absolute inset-0 grid place-items-center text-[13px] text-[#C5CED6]">
            {state === "starting" ? <Loader2 className="size-5 animate-spin" aria-label="Starting camera" /> : "Camera is off"}
          </div>
        ) : (
          <div className="pointer-events-none absolute inset-x-[18%] inset-y-[22%] rounded-md border-2 border-[#F0B323]/80" aria-hidden />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {state === "on" ? (
          <button type="button" onClick={stop} className="btn btn-ghost h-9 text-[13px]">
            <CameraOff className="size-4" aria-hidden /> Stop camera
          </button>
        ) : (
          <button type="button" onClick={() => void start()} disabled={disabled || state === "starting"} className="btn btn-ghost h-9 text-[13px]">
            <Camera className="size-4" aria-hidden /> Start camera
          </button>
        )}
        {devices.length > 1 ? (
          <select
            value={deviceId}
            onChange={(e) => {
              setDeviceId(e.target.value);
              if (state === "on") {
                stop();
              }
            }}
            className="field h-9 w-auto py-1 text-[13px]"
            aria-label="Camera"
          >
            <option value="">Default camera</option>
            {devices.map((d, i) => (
              <option key={d.deviceId || i} value={d.deviceId}>
                {d.label || `Camera ${i + 1}`}
              </option>
            ))}
          </select>
        ) : null}
      </div>
      {error ? <p className="text-[13px] text-[#9B2A22]">{error}</p> : null}
    </div>
  );
}
