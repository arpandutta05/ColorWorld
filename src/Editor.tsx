import { useEffect, useMemo, useRef, useState } from "react";
import { get, set } from "idb-keyval";
import { Undo2, Redo2, Maximize, CameraIcon, Upload } from "lucide-react";
import { canvas, render, layer, type Point, type Layer } from "./paint";
import { notify, useStore, useWords } from "./store";
import { download, exportPalette, share, type Project } from "./projects";
import Camera from "./Camera";
import { Catalogue } from "./Catalogue";
const defaults = [100, 100, 100, 100];
export default function Editor() {
  const t = useWords(),
    { palette, project } = useStore.getState();
  const [img, I] = useState<HTMLImageElement>(),
    [history, H] = useState<Layer[][]>([[]]),
    [step, S] = useState(0),
    [sel, A] = useState([0]),
    [mode, M] = useState("Tap"),
    [size, B] = useState(85),
    [settings, G] = useState(defaults),
    [camera, C] = useState(false),
    [points, P] = useState<Point[]>([]),
    [zoom, Z] = useState(1),
    [split, V] = useState(0),
    [saved, D] = useState<Project>(),
    [outline, O] = useState(false),
    [tint, T] = useState(false),
    [tolerance, U] = useState(50),
    [crop, K] = useState(false);
  const pinch = useRef(0),
    [report, R] = useState("");
  const stage = useRef<HTMLDivElement>(null),
    view = useRef<HTMLCanvasElement>(null),
    drag = useRef(false);
  const layers = history[step],
    index = sel[0],
    active = layers[index];
  function change(next: Layer[]) {
    const h = [...history.slice(0, step + 1), next].slice(-40);
    H(h);
    S(h.length - 1);
    P([]);
  }
  function edit(patch: Partial<Layer>) {
    change(layers.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }
  async function load(src: string, p?: Project) {
    try {
      const a = new Image();
      a.src = src;
      await a.decode();
      if (!p && src != "/room.png") {
        const k = Math.min(1, 1440 / Math.max(a.width, a.height)),
          c = canvas(Math.max(1, a.width * k), Math.max(1, a.height * k));
        c.drawImage(a, 0, 0, c.canvas.width, c.canvas.height);
        a.src = c.canvas.toDataURL("image/jpeg", 0.93);
        await a.decode();
      }
      const first = layer("Wall 1", palette[0]);
      if (src === "/room.png")
        first.strokes.push({ mode: "Sample", points: [[0, 0]], size: 1 });
      I(a);
      O(false);
      T(false);
      M("Tap");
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
      get<Project>(project).then((p) => load(p?.image || "/room.png", p));
    } else load("/room.png");
  }, []);
  function upload(f?: File) {
    if (!f || !/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 15000000)
      return notify("Choose JPG, PNG or WebP up to 15 MB");
    const url = URL.createObjectURL(f);
    load(url).finally(() => URL.revokeObjectURL(url));
  }
  const painted = useMemo(
    () =>
      img && render(img, layers, settings, outline ? index : -1, split, tint),
    [img, layers, settings, index, outline, split, tint],
  );
  useEffect(() => {
    const c = view.current?.getContext("2d");
    if (!painted || !c) return;
    c.drawImage(painted, 0, 0);
    c.strokeStyle = "#00efce";
    c.lineWidth = ["Brush", "Erase"].includes(mode) ? size : 4;
    c.beginPath();
    points.forEach(([x, y]) => c.lineTo(x, y));
    c.stroke();
  }, [painted, points, mode, size]);
  if (!img || !active)
    return (
      <div className="animate-pulse h-80 bg-stone-200">
        Preparing workspace…
      </div>
    );
  const photo = img;
  function finish(path: Point[]) {
    if (path.length) {
      edit({
        strokes: [
          ...active.strokes,
          { mode, size: mode === "Tap" ? tolerance : size, points: path },
        ],
      });
      V(0);
    }
  }
  function point(e: React.PointerEvent): Point {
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
  function record(): Project {
    const now = new Date().toISOString();
    return {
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
  function jump(n: number) {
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
        <button onClick={() => load("/room.png")}>Try sample room</button>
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
                    P([]);
                    O(true);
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
                    "Surface " + (layers.length + 1),
                    palette[layers.length % palette.length],
                  ),
                ]);
                A([layers.length]);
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
            {["Tap", "Polygon", "Freehand", "Brush", "Erase", "Pan"].map(
              (x) => (
                <button
                  key={x}
                  className={mode === x ? "on" : ""}
                  onClick={() => {
                    P([]);
                    M(x);
                  }}
                >
                  {x}
                </button>
              ),
            )}
          </div>
          {mode === "Polygon" && (
            <button disabled={points.length < 3} onClick={() => finish(points)}>
              Close polygon
            </button>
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
            {(["grow", "soft"] as const).map((k) => (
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
              <i style={{ background: active.shade?.hex }} /> {active.name} ·{" "}
              {active.shade?.shadeName || "No paint"}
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
                O(true);
                V(0);
              }}
            >
              Show mask
            </button>
          </div>
          <p>
            {mode === "Tap"
              ? active.strokes[0]?.mode === "Sample"
                ? "Wall selected. Choose a shade to preview it."
                : "Tap inside a wall, then choose a shade. Use Show mask to check the edges."
              : mode === "Polygon"
                ? "Tap corners, then close the polygon."
                : mode === "Pan"
                  ? "Scroll or swipe to pan."
                  : "Drag on the image to edit the selected surface."}
          </p>
          <div
            className="viewport"
            onTouchStart={(e) => {
              if (e.touches.length === 2) {
                drag.current = false;
                P([]);
                const [a, b] = Array.from(e.touches);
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
                touchAction: mode === "Pan" ? "auto" : "none",
              }}
              onPointerDown={(e) => {
                if (mode === "Pan" || !e.isPrimary) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                const pt = point(e);
                if (mode === "Tap") finish([pt]);
                else if (mode === "Polygon") P([...points, pt]);
                else {
                  drag.current = true;
                  P([pt]);
                }
              }}
              onPointerMove={(e) => {
                if (drag.current) P([...points, point(e)]);
              }}
              onPointerCancel={() => {
                drag.current = false;
                P([]);
              }}
              onPointerUp={(e) => {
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
            onChange={(e) => V(+e.target.value / 100)}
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
            <button onClick={() => V(1)}>Original</button>
            <button onClick={() => V(0.5)}>Split</button>
            <button
              onClick={() => {
                V(0);
                T(false);
                O(false);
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
                  render(img, layers, settings, -1, 0.5).toDataURL(),
                  "split.png",
                )
              }
            >
              Before / after
            </button>
            <button onClick={() => exportPalette(record())}>Palette</button>
            <button onClick={() => share(record().result)}>Share</button>
            <button onClick={() => R(record().result)}>Print / PDF</button>
          </div>
        </div>
        <article>
          <h3>
            {active.shade?.shadeName || "Choose a shade"}{" "}
            {active.shade?.shadeCode}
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
            selected={active.shade}
            choose={(shade) => {
              V(0);
              T(false);
              change(
                layers.map((l, i) => (sel.includes(i) ? { ...l, shade } : l)),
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
