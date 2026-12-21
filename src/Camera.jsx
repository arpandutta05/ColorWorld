import { useEffect, useRef, useState } from "react";
import { canvas } from "./paint";
function cameraMessage(error) {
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
export default function Camera({ close, upload }) {
  const pinch = useRef(null),
    [zoom, setZoom] = useState(1),
    v = useRef(null),
    [front, F] = useState(false),
    [photo, P] = useState(""),
    [error, E] = useState(""),
    [attempt, retry] = useState(0),
    [ready, setReady] = useState(false);
  function distance(touches) {
    const [a, b] = touches;
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }
  useEffect(() => {
    if (photo) return;
    let live = true,
      stream;
    function stop() {
      stream?.getTracks().forEach((t) => t.stop());
    }
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: front ? "user" : "environment",
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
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
      <article className="camera-dialog" role="dialog" aria-label="Camera">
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
            <div
              className="camera-frame"
              onTouchStart={(e) => {
                pinch.current =
                  e.touches.length === 2 ? distance(e.touches) / zoom : null;
              }}
              onTouchMove={(e) => {
                if (ready && e.touches.length === 2 && pinch.current)
                  setZoom(
                    Math.min(
                      4,
                      Math.max(
                        1,
                        Math.round((distance(e.touches) / pinch.current) * 10) /
                          10,
                      ),
                    ),
                  );
              }}
              onTouchEnd={() => {
                pinch.current = null;
              }}
              onTouchCancel={() => {
                pinch.current = null;
              }}
            >
              <video
                style={{ transform: "scale(" + zoom + ")" }}
                ref={v}
                autoPlay
                muted
                playsInline
                onCanPlay={() => setReady(true)}
              />
            </div>
            <div className="camera-zoom">
              <label htmlFor="camera-zoom">Zoom {zoom.toFixed(1)}×</label>
              <input
                id="camera-zoom"
                type="range"
                min="1"
                max="4"
                step="0.1"
                value={zoom}
                aria-valuetext={zoom + "×"}
                disabled={!ready}
                onChange={(e) => setZoom(Number(e.target.value))}
              />
              <button
                disabled={!ready || zoom === 1}
                onClick={() => setZoom(1)}
              >
                Reset zoom
              </button>
            </div>
            <button
              disabled={!ready}
              onClick={() => {
                setReady(false);
                setZoom(1);
                F(!front);
              }}
            >
              Switch camera
            </button>
            <button
              disabled={!ready}
              onClick={() => {
                const a = v.current;
                if (a.videoWidth) {
                  const w = a.videoWidth / zoom,
                    h = a.videoHeight / zoom;
                  const c = canvas(
                    Math.max(1, Math.round(w)),
                    Math.max(1, Math.round(h)),
                  );
                  c.drawImage(
                    a,
                    (a.videoWidth - w) / 2,
                    (a.videoHeight - h) / 2,
                    w,
                    h,
                    0,
                    0,
                    c.canvas.width,
                    c.canvas.height,
                  );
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
