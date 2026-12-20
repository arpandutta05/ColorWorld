import { useEffect, useRef, useState } from "react";
import { canvas } from "./paint";
export default function Camera({ close }: { close: (s?: string) => void }) {
  const v = useRef<HTMLVideoElement>(null),
    [front, F] = useState(false),
    [photo, P] = useState(""),
    [error, E] = useState(false);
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
        if (live) v.current!.srcObject = stream;
        else stop();
      } catch {
        if (live) E(true);
      }
    }
    start();
    return () => {
      live = false;
      stop();
    };
  }, [front, photo]);
  return (
    <div className="veil">
      <article>
        {error ? (
          "Camera unavailable. Check permission and HTTPS, or upload a photo."
        ) : photo ? (
          <>
            <img src={photo} alt="Captured" />
            <button onClick={() => P("")}>Retake</button>
            <button onClick={() => close(photo)}>Use photo</button>
          </>
        ) : (
          <>
            <video ref={v} autoPlay muted playsInline />
            <button onClick={() => F(!front)}>Switch camera</button>
            <button
              onClick={() => {
                const a = v.current!;
                if (a.videoWidth) {
                  const c = canvas(a.videoWidth, a.videoHeight);
                  c.drawImage(a, 0, 0);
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
