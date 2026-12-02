"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, RefreshCw } from "lucide-react";
import { Button, Notice } from "../ui";

type CameraState = "idle" | "starting" | "live" | "captured" | "denied" | "unsupported";

/**
 * Live front-camera capture (DRIVER_API.md §5.2: live photo, not the gallery).
 * Draws the frame to a canvas and hands back a JPEG blob.
 */
export function SelfieCamera({ onCapture, disabled }: { onCapture: (blob: Blob | null) => void; disabled?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [state, setState] = useState<CameraState>("idle");
  const [preview, setPreview] = useState<string | null>(null);

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setState("unsupported");
      return;
    }
    setState("starting");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      stream.current = s;
      if (video.current) {
        video.current.srcObject = s;
        await video.current.play().catch(() => {});
      }
      setState("live");
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      setState(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "unsupported");
    }
  }, []);

  useEffect(() => stop, [stop]);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const capture = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // The preview is mirrored with CSS for comfort; the frame drawn here is the true, un-mirrored image.
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        stop();
        setPreview(URL.createObjectURL(blob));
        setState("captured");
        onCapture(blob);
      },
      "image/jpeg",
      0.9,
    );
  };

  const retake = () => {
    setPreview(null);
    onCapture(null);
    start();
  };

  return (
    <div>
      <div className="relative mx-auto aspect-[3/4] w-full max-w-[15rem] sm:max-w-xs overflow-hidden rounded-xl border border-brand-hairline bg-brand-canvas-soft">
        <video
          ref={video}
          playsInline
          muted
          className={state === "live" || state === "starting" ? "absolute inset-0 size-full -scale-x-100 object-cover" : "hidden"}
        />
        {preview && state === "captured" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Your selfie" className="absolute inset-0 size-full object-cover" />
        )}
        {state === "live" && (
          <div aria-hidden className="pointer-events-none absolute inset-[12%] rounded-[50%] border-2 border-white/80 shadow-[0_0_0_999px_rgba(0,0,0,0.25)]" />
        )}
        {(state === "idle" || state === "denied" || state === "unsupported") && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-sm text-brand-ink-muted">
            <Camera aria-hidden className="size-6" />
            {state === "idle" ? "Your camera turns on when you're ready." : "Camera unavailable"}
          </div>
        )}
      </div>

      {state === "denied" && (
        <Notice tone="warning" className="mt-4">
          Camera access is blocked. Allow the camera for this site in your browser settings, then try again.
        </Notice>
      )}
      {state === "unsupported" && (
        <Notice tone="warning" className="mt-4">
          This browser can&apos;t open the camera. Use Chrome or Safari on your phone, or the Riderr mobile app.
        </Notice>
      )}

      <div className="mt-4 flex justify-center gap-2">
        {(state === "idle" || state === "denied" || state === "unsupported") && (
          <Button onClick={start} disabled={disabled}>
            <Camera aria-hidden className="size-4" />
            {state === "idle" ? "Turn on camera" : "Try again"}
          </Button>
        )}
        {state === "starting" && <Button loading>Starting camera</Button>}
        {state === "live" && (
          <Button onClick={capture} disabled={disabled}>
            <Camera aria-hidden className="size-4" />
            Take photo
          </Button>
        )}
        {state === "captured" && (
          <Button variant="secondary" onClick={retake} disabled={disabled}>
            <RefreshCw aria-hidden className="size-4" />
            Retake
          </Button>
        )}
      </div>
    </div>
  );
}
