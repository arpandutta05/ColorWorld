import { roomImage } from "./images";
import { useEffect, useMemo, useRef, useState } from "react";
import { sampleMask } from "./sample";
import { get, set } from "idb-keyval";
import { Undo2, Redo2, Maximize, CameraIcon, Upload } from "lucide-react";
import {
  polygonOutline,
  surfaceAt,
  canvas,
  render,
  compare,
  layer,
} from "./paint";
import { demo, notify, useStore, useWords } from "./store";
import { download, exportPalette, share } from "./projects";
import Camera from "./Camera";
import { Catalogue } from "./Catalogue";
const defaults = [100, 100, 100, 100];
export default function Editor() {
  const t = useWords(),
    { palette, project } = useStore.getState();
  const [img, I] = useState(),
    [history, H] = useState([[]]),
    [step, S] = useState(0),
    [sel, A] = useState([0]),
    [add, setAdd] = useState(false),
    [mode, M] = useState("Tap"),
    [size, B] = useState(85),
    [settings, G] = useState(defaults),
    [camera, C] = useState(false),
    [points, P] = useState([]),
    [zoom, Z] = useState(1),
    [split, V] = useState(0),
    [saved, D] = useState(),
    [outline, O] = useState(false),
    [tint, T] = useState(false),
    [tolerance, U] = useState(50),
    [crop, K] = useState(false);
  const [protect, setProtect] = useState(true);
  const [guard, setGuard] = useState();
  const [accent, setAccent] = useState();
  const [editing, setEditing] = useState(false);
  const [applied, setApplied] = useState(false);
  const layers = history[step],
    index = sel[0],
    active = layers[index];
  const newPolygon =
    mode === "Polygon" && !add && !editing && (!applied || points.length > 0);
  const polygonShade =
    accent ??
    demo.find(
      (s) =>
        s.hex !== active?.shade?.hex &&
        !layers.some((l) => l.shade?.hex === s.hex),
    ) ??
    demo[1];
  const smartTool = mode !== "Erase";
  const pan = useRef(null);
  const waiting = smartTool && protect && (!guard || guard === "failed");
  const blocked = smartTool && protect && !waiting ? guard : undefined;
  const displayed = newPolygon ? polygonShade : active?.shade;
  useEffect(() => {
    if (!img || !smartTool || !protect || guard) return;
    let cancelled = false;
    import("./foreground")
      .then((m) => m.foreground(img))
      .then((mask) => {
        if (!cancelled) setGuard(mask);
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) setGuard("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [img, smartTool, protect, guard]);
  const vertex = useRef(-1);
  const gesture = useRef(null);
  const pinch = useRef(0),
    [report, R] = useState("");
  const stage = useRef(null),
    view = useRef(null),
    drag = useRef(false);
  function change(next, keepDraft = false) {
    const h = [...history.slice(0, step + 1), next].slice(-40);
    H(h);
    S(h.length - 1);
    if (!keepDraft) P([]);
  }
  function edit(patch) {
    change(layers.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }
  async function load(src, p) {
    try {
      const a = new Image();
      a.src = src;
      await a.decode();
      if (!p && src != roomImage) {
        const k = Math.min(1, 1440 / Math.max(a.width, a.height)),
          c = canvas(Math.max(1, a.width * k), Math.max(1, a.height * k));
        c.drawImage(a, 0, 0, c.canvas.width, c.canvas.height);
        a.src = c.canvas.toDataURL("image/jpeg", 0.93);
        await a.decode();
      }
      const first = layer("Wall 1", palette[0]);
      if (src === roomImage)
        first.strokes.push({ mode: "Sample", points: [[0, 0]], size: 1 });
      I(a);
      setGuard(src === roomImage || p?.sample ? "sample" : undefined);
      setProtect(true);
      setEditing(false);
      setApplied(false);
      setAccent(undefined);
      O(false);
      T(false);
      M("Tap");
      setAdd(false);
      H([p?.layers || [first]]);
      S(0);
      A([0]);
      P([]);
      Z(1);
      V(0);
      G(p?.settings || defaults);
      D(p);
      K(false);
    } catch {
      notify("Could not open image");
    }
  }
  useEffect(() => {
    if (project) {
      useStore.setState({ project: "" });
      get(project).then((p) => load(p?.image || roomImage, p));
    } else load(roomImage);
  }, []);
  function upload(f) {
    if (!f || !/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 15000000)
      return notify("Choose JPG, PNG or WebP up to 15 MB");
    const url = URL.createObjectURL(f);
    load(url).finally(() => URL.revokeObjectURL(url));
  }
  function preview(value) {
    T(false);
    O(false);
    V(value);
    P([]);
    vertex.current = -1;
  }
  const tracing = mode === "Polygon" && points.length > 0 && editing && !add;
  const protectionMask = useMemo(() => {
    if (!img || !smartTool || !protect || !guard || guard === "failed") return;
    const ctx = canvas(img.width, img.height);
    if (guard === "sample") {
      ctx.drawImage(img, 0, 0);
      const pixels = ctx.getImageData(0, 0, img.width, img.height);
      ctx.clearRect(0, 0, img.width, img.height);
      sampleMask(ctx, pixels.data);
    } else {
      const pixels = ctx.createImageData(img.width, img.height);
      for (let i = 0; i < guard.length; i++)
        pixels.data[4 * i + 3] = guard[i] ? 0 : 255;
      ctx.putImageData(pixels, 0, 0);
    }
    return ctx.canvas;
  }, [img, smartTool, protect, guard]);
  // Reuse the full-resolution drawing surface across pointer moves.
  const scratch = useMemo(
    () =>
      protectionMask
        ? canvas(protectionMask.width, protectionMask.height)
        : null,
    [protectionMask],
  );
  const painted = useMemo(
    () =>
      img &&
      render(
        img,
        tracing ? layers.filter((_, i) => i !== index) : layers,
        settings,
        !tracing && (outline || tint) ? index : -1,
        0,
        !tracing && tint,
      ),
    [img, layers, settings, index, outline, tint, tracing],
  );
  useEffect(() => {
    const c = view.current?.getContext("2d");
    if (!painted || !c) return;
    c.clearRect(0, 0, painted.width, painted.height);
    c.drawImage(painted, 0, 0);
    if (img) compare(c, img, split);
    if (!points.length) return;
    const scale = painted.width / c.canvas.getBoundingClientRect().width;
    c.strokeStyle = "#00efce";
    c.lineWidth = ["Brush", "Erase"].includes(mode) ? size : 4;
    c.beginPath();
    const outlinePoints = mode === "Polygon" ? polygonOutline(points) : points;
    outlinePoints.forEach(([x, y]) => c.lineTo(x, y));
    if (mode === "Polygon" || mode === "Freehand") {
      if (points.length >= 3) {
        c.closePath();
        const fill = (displayed?.hex ?? "#00efce") + "aa";
        if (protectionMask) {
          const overlay = scratch;
          overlay.globalCompositeOperation = "source-over";
          overlay.clearRect(0, 0, painted.width, painted.height);
          overlay.beginPath();
          overlay.drawImage(protectionMask, 0, 0);
          overlay.globalCompositeOperation = "source-in";
          overlay.fillStyle = fill;
          overlay.fillRect(0, 0, painted.width, painted.height);
          c.save();
          c.clip();
          c.drawImage(overlay.canvas, 0, 0);
          c.restore();
        } else if (!waiting) {
          c.fillStyle = fill;
          c.fill();
        }
      }
      c.lineWidth = 2 * scale;
      c.stroke();
      if (mode === "Polygon")
        points.forEach(([x, y], i) => {
          c.beginPath();
          c.arc(x, y, 6 * scale, 0, Math.PI * 2);
          c.fillStyle = i === 0 ? "#00efce" : "white";
          c.fill();
          c.strokeStyle = "#143444";
          c.stroke();
        });
    } else if (protectionMask) {
      const overlay = scratch;
      overlay.globalCompositeOperation = "source-over";
      overlay.clearRect(0, 0, painted.width, painted.height);
      overlay.beginPath();
      overlay.lineCap = "round";
      overlay.lineJoin = "round";
      overlay.lineWidth = size;
      overlay.strokeStyle = "#00efce88";
      points.forEach(([x, y]) => overlay.lineTo(x, y));
      overlay.lineTo(points.at(-1)[0] + 0.1, points.at(-1)[1]);
      overlay.stroke();
      overlay.globalCompositeOperation = "destination-in";
      overlay.drawImage(protectionMask, 0, 0);
      c.drawImage(overlay.canvas, 0, 0);
    } else c.stroke();
  }, [
    painted,
    points,
    mode,
    size,
    img,
    split,
    zoom,
    displayed,
    protectionMask,
    scratch,
    waiting,
  ]);
  if (!img || !active)
    return (
      <div className="animate-pulse h-80 bg-stone-200">
        Preparing workspace…
      </div>
    );
  const photo = img;
  function protectedPoint([x, y]) {
    return (
      protectionMask &&
      protectionMask.getContext("2d").getImageData(x, y, 1, 1).data[3] < 128
    );
  }
  function pickWall(pt) {
    if (waiting)
      return notify(
        guard ? "Protection unavailable" : "Detecting objects. Please wait.",
      );
    if (protectedPoint(pt))
      return notify("Protected object. Tap the wall beside it.");
    const hit = surfaceAt(photo, layers, pt);
    if (hit < 0)
      return notify("No wall here yet. Use Tap to select one first.");
    A([hit]);
    P([]);
    setEditing(false);
    setApplied(true);
    setAdd(false);
    V(0);
    O(!tint);
    notify(layers[hit].name + " selected. Choose a shade to recolour it.");
  }
  function finish(path) {
    if (mode === "Freehand" && path.length < 3)
      return notify("Draw a loop around the wall.");
    if (mode === "Tap" && protectedPoint(path[0]))
      return notify("Protected object. Tap the wall beside it.");
    if (waiting)
      return notify(
        guard ? "Protection unavailable" : "Detecting objects. Please wait.",
      );
    if (mode === "Polygon") {
      path = polygonOutline(path);
      let area = 0;
      for (let i = 0; i < path.length; i++) {
        const a = path[i],
          b = path[(i + 1) % path.length];
        area += a[0] * b[1] - a[1] * b[0];
      }
      if (Math.abs(area) < 1)
        return notify("Place at least three corners around the wall.");
    }
    if (mode === "Polygon") {
      setApplied(true);
      setEditing(false);
      setAccent(undefined);
      O(false);
      T(false);
      V(0);
      if (newPolygon) {
        const fresh = active.strokes.length > 0;
        const target = fresh
          ? layer("Polygon " + (layers.length + 1), polygonShade)
          : { ...active, shade: polygonShade };
        target.strokes = [{ mode, size, points: path, blocked }];
        change(
          fresh
            ? [...layers, target]
            : layers.map((l, i) => (i === index ? target : l)),
        );
        A([fresh ? layers.length : index]);
        notify("Polygon painted. Choose a shade to recolour it.");
        return;
      }
    }
    if (path.length) {
      edit({
        strokes: [
          ...(add || !["Tap", "Polygon", "Freehand"].includes(mode)
            ? active.strokes
            : []),
          {
            mode,
            size: mode === "Tap" ? tolerance : size,
            points: path,
            blocked,
          },
        ],
      });
      V(0);
    }
  }
  function point(e) {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.max(
        0,
        Math.min(
          photo.width - 1,
          Math.floor(((e.clientX - r.left) * photo.width) / r.width),
        ),
      ),
      Math.max(
        0,
        Math.min(
          photo.height - 1,
          Math.floor(((e.clientY - r.top) * photo.height) / r.height),
        ),
      ),
    ];
  }
  function record() {
    const now = new Date().toISOString();
    return {
      sample: guard === "sample",
      name: saved?.name || "My room",
      id: saved?.id || crypto.randomUUID(),
      created: saved?.created || now,
      modified: now,
      image: photo.src.startsWith("data:")
        ? photo.src
        : render(photo, [], settings).toDataURL("image/jpeg", 0.94),
      result: render(photo, layers, settings).toDataURL("image/jpeg", 0.94),
      layers,
      settings,
    };
  }
  function jump(n) {
    A([0]);
    S(n);
    P([]);
  }
  return (
    <>
      <div className="row">
        <label className="primary">
          <Upload />
          {t[17]}
          <input
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => upload(e.target.files?.[0])}
          />
        </label>
        <button onClick={() => C(true)}>
          <CameraIcon />
          {t[18]}
        </button>
        <button onClick={() => load(roomImage)}>Try sample room</button>
        <button
          onClick={async () => {
            const p = record(),
              name = prompt("Project name", p.name)?.trim();
            if (name)
              try {
                p.name = name;
                await set(p.id, p);
                D(p);
                notify("Saved on this device");
              } catch {
                notify("Cannot save. Check device storage.");
              }
          }}
        >
          {t[19]}
        </button>
      </div>
      {camera && (
        <Camera
          upload={(file) => {
            C(false);
            upload(file);
          }}
          close={(s) => {
            C(false);
            if (s) load(s);
          }}
        />
      )}
      <div className="studio">
        <article>
          <h3>Surfaces</h3>
          <small>Select a name to edit. Tick more to paint together.</small>
          <div className="surfaces">
            {layers.map((l, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  aria-label={"Include " + l.name}
                  checked={sel.includes(i)}
                  disabled={i === index}
                  onChange={() =>
                    A(
                      sel.includes(i)
                        ? sel.filter((j) => j !== i)
                        : [...sel, i],
                    )
                  }
                />
                <button
                  className={i === index ? "on" : ""}
                  onClick={() => {
                    A([i]);
                    setApplied(true);
                    setEditing(false);
                    setAccent(undefined);
                    P([]);
                    V(0);
                    setAdd(false);
                  }}
                >
                  <i style={{ background: l.shade?.hex }} />
                  {l.name}
                </button>
              </div>
            ))}
          </div>
          <div className="row">
            <button
              onClick={() => {
                change([
                  ...layers,
                  layer(
                    "Wall " + (layers.length + 1),
                    palette[layers.length % palette.length],
                  ),
                ]);
                A([layers.length]);
                preview(0);
                setAdd(false);
                M("Tap");
              }}
            >
              + Surface
            </button>
            <button
              onClick={() => {
                const name = prompt("Surface name", active.name)?.trim();
                if (name) edit({ name });
              }}
            >
              Rename
            </button>
            <button onClick={() => edit({ shade: undefined })}>
              Clear paint
            </button>
            <button
              disabled={layers.length === 1}
              onClick={() => {
                change(layers.filter((_, i) => i !== index));
                A([0]);
              }}
            >
              Remove
            </button>
          </div>
          <button
            disabled={!active.strokes.length}
            onClick={() => edit({ strokes: [] })}
          >
            Clear selection
          </button>
          <h3>Wall selection</h3>
          <div className="row">
            {[
              "Tap",
              "Polygon",
              "Freehand",
              "Brush",
              "Erase",
              "Pick wall",
              "Pan",
            ].map((x) => (
              <button
                key={x}
                className={mode === x ? "on" : ""}
                onClick={() => {
                  P([]);
                  M(x);
                  if (x === "Pan" && zoom === 1) {
                    Z(1.5);
                    requestAnimationFrame(() => {
                      const box = view.current?.parentElement;
                      if (box)
                        box.scrollTo(
                          (box.scrollWidth - box.clientWidth) / 2,
                          (box.scrollHeight - box.clientHeight) / 2,
                        );
                    });
                  }
                  V(0);
                  setEditing(false);
                  setApplied(false);
                  setAccent(undefined);
                  if (x === "Polygon") {
                    setAdd(false);
                    T(false);
                    O(false);
                  }
                }}
              >
                {x}
              </button>
            ))}
          </div>
          {["Tap", "Polygon", "Freehand"].includes(mode) && (
            <label>
              <input
                type="checkbox"
                checked={add}
                onChange={(e) => {
                  setAdd(e.target.checked);
                  P([]);
                }}
              />{" "}
              Add to selection
            </label>
          )}
          {smartTool && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={protect}
                  onChange={(e) => setProtect(e.target.checked)}
                />{" "}
                Protect foreground
              </label>
              {protect && (
                <small role="status">
                  {guard === "failed"
                    ? "Detection unavailable. Turn off protection for manual painting."
                    : guard
                      ? "Protection ready"
                      : "Detecting objects..."}
                </small>
              )}
            </>
          )}
          {["Brush", "Erase"].includes(mode) && (
            <label>
              Brush size {size}
              <input
                type="range"
                min="1"
                max="150"
                value={size}
                onChange={(e) => B(+e.target.value)}
              />
            </label>
          )}
          <details className="edge-options">
            <summary>Fine-tune edges</summary>
            {mode === "Tap" && (
              <label>
                Tap tolerance {tolerance}
                <input
                  type="range"
                  min="1"
                  max="150"
                  value={tolerance}
                  onChange={(e) => U(+e.target.value)}
                />
              </label>
            )}
            {mode === "Tap" && active.strokes.at(-1)?.mode === "Tap" && (
              <button
                disabled={active.strokes.at(-1)?.size === tolerance}
                onClick={() => {
                  const strokes = active.strokes.slice();
                  strokes[strokes.length - 1] = {
                    ...strokes[strokes.length - 1],
                    size: tolerance,
                  };
                  edit({ strokes });
                  V(0);
                }}
              >
                Refine last tap
              </button>
            )}
            {["grow", "soft"].map((k) => (
              <label key={k}>
                {k === "grow" ? "Shrink / expand" : "Softness"} {active[k]} px
                <input
                  type="range"
                  min={k === "grow" ? -8 : 0}
                  max="8"
                  value={active[k]}
                  onChange={(e) => edit({ [k]: +e.target.value })}
                />
              </label>
            ))}
            <button
              onClick={() => {
                U(50);
                B(85);
                edit({ grow: 0, soft: 1 });
              }}
            >
              Restore defaults
            </button>
          </details>
        </article>
        <div
          className="workspace"
          ref={stage}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            upload(e.dataTransfer.files[0]);
          }}
        >
          <div className="selection-bar">
            <strong>
              <i style={{ background: displayed?.hex }} />{" "}
              {newPolygon ? "New polygon" : active.name} ·{" "}
              {displayed?.shadeName || "No paint"}
            </strong>
            <button
              aria-pressed={outline}
              onClick={() => {
                O(!outline);
                T(false);
                V(0);
              }}
            >
              Outline
            </button>
            <button
              aria-pressed={tint}
              onClick={() => {
                T(!tint);
                O(false);
                V(0);
              }}
            >
              {tint ? "Hide mask" : "Show mask"}
            </button>
          </div>
          <p>
            {mode === "Pick wall"
              ? "Tap a previously selected wall to switch to it. Choose a shade to recolour it. Use Tap for a new wall."
              : mode === "Tap"
                ? active.strokes[0]?.mode === "Sample"
                  ? "Sample selected. Tap to replace it or use Polygon to trace the wall."
                  : "Tap inside the wall to select it. Use Polygon for precise edges."
                : mode === "Polygon"
                  ? "Tap around the wall in order. Drag to adjust. Tap the green first point or Close polygon to apply."
                  : mode === "Pan"
                    ? "Drag to move the zoomed photo. Tap without dragging to pick an existing wall."
                    : mode === "Freehand"
                      ? "Draw around the wall and release to fill it. The ends connect automatically."
                      : "Drag on the image to edit the selected surface."}
          </p>
          {mode === "Pick wall" &&
            active.strokes.length === 1 &&
            active.strokes[0].mode === "Polygon" && (
              <button
                onClick={() => {
                  M("Polygon");
                  setEditing(true);
                  P(active.strokes[0].points);
                }}
              >
                Edit corners
              </button>
            )}
          {mode === "Polygon" && (
            <div className="row">
              <button
                disabled={points.length < 3 || waiting}
                onClick={() => finish(points)}
              >
                Close polygon
              </button>
              <button
                disabled={!points.length}
                onClick={() => P(points.slice(0, -1))}
              >
                Undo point
              </button>
              <button
                disabled={!points.length}
                onClick={() => {
                  setEditing(false);
                  setApplied(false);
                  P([]);
                }}
              >
                Start over
              </button>
              {!points.length &&
                !add &&
                active.strokes.length === 1 &&
                active.strokes[0].mode === "Polygon" && (
                  <button
                    onClick={() => {
                      setEditing(true);
                      P(active.strokes[0].points);
                    }}
                  >
                    Edit corners
                  </button>
                )}
            </div>
          )}
          <div
            className="viewport"
            onTouchStart={(e) => {
              if (e.touches.length === 2) {
                drag.current = false;
                if (mode === "Polygon") {
                  if (gesture.current) P(gesture.current.before);
                  gesture.current = null;
                } else P([]);
                const [a, b] = Array.from(e.touches);
                vertex.current = -1;
                pan.current = null;
                pinch.current =
                  Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) /
                  zoom;
              }
            }}
            onTouchMove={(e) => {
              if (e.touches.length === 2 && pinch.current) {
                const [a, b] = Array.from(e.touches);
                Z(
                  Math.min(
                    4,
                    Math.max(
                      1,
                      Math.round(
                        (Math.hypot(
                          a.clientX - b.clientX,
                          a.clientY - b.clientY,
                        ) /
                          pinch.current) *
                          10,
                      ) / 10,
                    ),
                  ),
                );
              }
            }}
          >
            <canvas
              ref={view}
              width={img.width}
              height={img.height}
              style={{
                width: zoom * 100 + "%",
                touchAction: "none",
                cursor:
                  mode === "Pan"
                    ? "grab"
                    : mode === "Pick wall"
                      ? "pointer"
                      : "crosshair",
              }}
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return;
                const pt = point(e);
                if (mode === "Pick wall") return pickWall(pt);
                e.currentTarget.setPointerCapture(e.pointerId);
                if (mode === "Pan") {
                  const box = e.currentTarget.parentElement;
                  pan.current = {
                    box,
                    pt,
                    x: e.clientX,
                    y: e.clientY,
                    left: box.scrollLeft,
                    top: box.scrollTop,
                    moved: false,
                  };
                  return;
                }
                if (waiting && mode !== "Polygon")
                  return notify(
                    guard
                      ? "Protection unavailable"
                      : "Detecting objects. Please wait.",
                  );
                if (mode === "Tap") finish([pt]);
                else if (mode === "Polygon") {
                  V(0);
                  const radius =
                    ((e.pointerType === "touch" ? 14 : 8) * photo.width) /
                    e.currentTarget.getBoundingClientRect().width;
                  vertex.current = points.findIndex(
                    ([x, y]) => Math.hypot(x - pt[0], y - pt[1]) <= radius,
                  );
                  gesture.current = {
                    before: points,
                    x: e.clientX,
                    y: e.clientY,
                    close: vertex.current === 0 && points.length >= 3,
                  };
                  if (vertex.current < 0) {
                    vertex.current = points.length;
                    P([...points, pt]);
                  }
                } else {
                  drag.current = true;
                  P([pt]);
                }
              }}
              onPointerMove={(e) => {
                if (!e.isPrimary) return;
                const p = pan.current;
                if (p) {
                  const dx = e.clientX - p.x,
                    dy = e.clientY - p.y;
                  if (Math.hypot(dx, dy) > 4) p.moved = true;
                  if (p.moved) p.box.scrollTo(p.left - dx, p.top - dy);
                  return;
                }
                if (vertex.current >= 0 && e.isPrimary) {
                  const g = gesture.current;
                  if (g?.close) {
                    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 4)
                      return;
                    g.close = false;
                  }
                  const pt = point(e),
                    v = vertex.current;
                  P((prev) => prev.map((p, i) => (i === v ? pt : p)));
                } else if (drag.current) P([...points, point(e)]);
              }}
              onPointerCancel={(e) => {
                if (!e.isPrimary) return;
                pan.current = null;
                vertex.current = -1;
                drag.current = false;
                if (mode === "Polygon") {
                  if (gesture.current) P(gesture.current.before);
                  gesture.current = null;
                } else P([]);
              }}
              onPointerUp={(e) => {
                if (!e.isPrimary) return;
                if (pan.current) {
                  const p = pan.current;
                  pan.current = null;
                  if (!p.moved) pickWall(p.pt);
                  return;
                }
                const g = gesture.current;
                gesture.current = null;
                if (g?.close && mode === "Polygon") finish(g.before);
                vertex.current = -1;
                if (drag.current) {
                  drag.current = false;
                  finish([...points, point(e)]);
                }
              }}
            />
          </div>
          <input
            type="range"
            aria-label="Compare"
            value={split * 100}
            onChange={(e) => preview(+e.target.value / 100)}
          />
          <div className="row">
            <button
              disabled={!step}
              aria-label="Undo"
              onClick={() => jump(step - 1)}
            >
              <Undo2 />
            </button>
            <button
              disabled={step === history.length - 1}
              aria-label="Redo"
              onClick={() => jump(step + 1)}
            >
              <Redo2 />
            </button>
            <button onClick={() => Z(zoom >= 3 ? 1 : zoom + 0.5)}>
              {zoom}×
            </button>
            <button onClick={() => preview(1)}>Original</button>
            <button onClick={() => preview(0.5)}>Split</button>
            <button
              onClick={() => {
                preview(0);
              }}
            >
              Painted
            </button>
            <button
              aria-label="Fullscreen"
              onClick={() =>
                document.fullscreenElement
                  ? document.exitFullscreen()
                  : stage.current
                      ?.requestFullscreen?.()
                      .catch(() => notify("Fullscreen unavailable"))
              }
            >
              <Maximize />
            </button>
            <button
              onClick={() => {
                preview(0);
                M("Tap");
                setAdd(false);
                Z(1);
                change([layer("Wall 1", palette[0])]);
                A([0]);
                G(defaults);
              }}
            >
              Reset room
            </button>
          </div>
          <details>
            <summary>Adjust paint & photo</summary>
            {["Intensity", "Opacity", "Brightness", "Saturation"].map(
              (x, i) => (
                <label key={x}>
                  {x}
                  <input
                    type="range"
                    max={i < 2 ? 100 : 200}
                    value={settings[i]}
                    onChange={(e) =>
                      G(settings.map((v, j) => (j === i ? +e.target.value : v)))
                    }
                  />
                </label>
              ),
            )}
            <p>Photo transforms start a fresh design.</p>
            <button
              onClick={() => {
                const c = canvas(img.height, img.width);
                c.translate(img.height, 0);
                c.rotate(Math.PI / 2);
                c.drawImage(img, 0, 0);
                load(c.canvas.toDataURL());
              }}
            >
              Rotate
            </button>
            <button onClick={() => K(!crop)}>Crop</button>
            {crop && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const [x, y, w, h] = Array.from(
                    new FormData(e.currentTarget).values(),
                  ).map(Number);
                  if (x + w > img.width || y + h > img.height)
                    return notify("Crop exceeds image");
                  const c = canvas(w, h);
                  c.drawImage(img, -x, -y);
                  load(c.canvas.toDataURL());
                }}
              >
                {["Left", "Top", "Width", "Height"].map((x, i) => (
                  <label key={x}>
                    {x}
                    <input
                      required
                      type="number"
                      name={x}
                      min={i < 2 ? 0 : 1}
                      defaultValue={[0, 0, img.width, img.height][i]}
                    />
                  </label>
                ))}
                <button>Apply crop</button>
              </form>
            )}
          </details>
          <div className="row">
            <button
              className="primary"
              onClick={() => download(record().result, "design.jpg")}
            >
              Download
            </button>
            <button
              onClick={() =>
                download(
                  render(
                    img,
                    layers,
                    settings,
                    -1,
                    split > 0 && split < 1 ? split : 0.5,
                  ).toDataURL(),
                  "split.png",
                )
              }
            >
              Download before / after
            </button>
            <button onClick={() => exportPalette(record())}>Palette</button>
            <button onClick={() => share(record().result)}>Share</button>
            <button onClick={() => R(record().result)}>Print / PDF</button>
          </div>
        </div>
        <article>
          <h3>
            {newPolygon ? "Polygon paint - " : ""}
            {displayed?.shadeName || "Choose a shade"} {displayed?.shadeCode}
          </h3>
          {palette.length > 1 && (
            <button
              onClick={() =>
                change(
                  layers.map((l, i) => ({
                    ...l,
                    shade: palette[i % palette.length],
                  })),
                )
              }
            >
              Apply combination
            </button>
          )}
          <Catalogue
            selected={displayed}
            choose={(shade) => {
              if (newPolygon) {
                setAccent(shade);
                V(0);
                return;
              }
              V(0);
              T(false);
              change(
                layers.map((l, i) => (sel.includes(i) ? { ...l, shade } : l)),
                mode === "Polygon",
              );
            }}
          />
        </article>
      </div>
      <div className="report">
        <h2>Dutta Colour World</h2>Achinta Dutta ·{" "}
        {new Date().toLocaleDateString()}
        <img src={img.src} />
        {report && (
          <img
            src={report}
            onLoad={() => {
              window.print();
              R("");
            }}
          />
        )}
        {layers.map((l, i) => (
          <p key={i}>
            <i style={{ background: l.shade?.hex }} />
            {l.name} — {l.shade?.shadeName}{" "}
            {l.shade?.shadeCode || "Demo / original"}
          </p>
        ))}
        Developed by Arpan Dutta
      </div>
    </>
  );
}
