import { useEffect, useRef, useState } from "react";
import { canvas } from "./paint";
function cameraMessage(error: unknown) {
  if (!window.isSecureContext)
    return "Open this page over HTTPS or localhost to use the camera.";
  if (!navigator.mediaDevices?.getUserMedia)
    return "Open this site directly in a browser with camera support.";
  switch (error instanceof Error ? error.name : "") {
    case "NotAllowedError":
    case "SecurityError":
      return "Camera access was blocked. Allow Camera in the browser’s site settings and your device privacy settings, then retry.";
    case "NotFoundError":
    case "OverconstrainedError":
      return "No camera was found. Connect a camera or choose a photo.";
    case "AbortError":
    case "NotReadableError":
      return "The camera could not start. Close other apps using it and retry.";
    default:
      return "Try another browser or choose a photo from your device.";
  }
}
export default function Camera({
  close,
  upload,
}: {
  close: (s?: string) => void;
  upload: (file: File) => void;
}) {
  const v = useRef<HTMLVideoElement>(null),
    [front, F] = useState(false),
    [photo, P] = useState(""),
    [error, E] = useState(""),
    [attempt, retry] = useState(0),
    [ready, setReady] = useState(false);
  useEffect(() => {
    if (photo) return;
    let live = true,
      stream: MediaStream | undefined;
    function stop() {
      stream?.getTracks().forEach((t) => t.stop());
    }
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: front ? "user" : "environment" },
        });
        if (live && v.current) {
          v.current.srcObject = stream;
          await v.current.play();
        } else stop();
      } catch (err) {
        stop();
        if (live) E(cameraMessage(err));
      }
    }
    start();
    return () => {
      live = false;
      stop();
    };
  }, [front, photo, attempt]);
  return (
    <div className="veil">
      <article role="dialog" aria-label="Camera">
        {error ? (
          <>
            <h3>Camera unavailable</h3>
            <p role="alert">{error}</p>
            <div className="row">
              <button
                onClick={() => {
                  E("");
                  retry(attempt + 1);
                }}
              >
                Retry camera
              </button>
              <label className="primary">
                Choose photo
                <input
                  className="sr-only"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) upload(f);
                  }}
                />
              </label>
            </div>
          </>
        ) : photo ? (
          <>
            <img src={photo} alt="Captured" />
            <button onClick={() => P("")}>Retake</button>
            <button onClick={() => close(photo)}>Use photo</button>
          </>
        ) : (
          <>
            {!ready && <p>Waiting for camera access…</p>}
            <video
              ref={v}
              autoPlay
              muted
              playsInline
              onCanPlay={() => setReady(true)}
            />
            <button
              disabled={!ready}
              onClick={() => {
                setReady(false);
                F(!front);
              }}
            >
              Switch camera
            </button>
            <button
              disabled={!ready}
              onClick={() => {
                const a = v.current!;
                if (a.videoWidth) {
                  const c = canvas(a.videoWidth, a.videoHeight);
                  c.drawImage(a, 0, 0);
                  setReady(false);
                  P(c.canvas.toDataURL("image/jpeg"));
                }
              }}
            >
              Capture
            </button>
          </>
        )}
        <button onClick={() => close()}>Close</button>
      </article>
    </div>
  );
}
