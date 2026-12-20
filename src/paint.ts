import { rgb, type Shade } from "./store";
export type Point = [number, number];
export type Stroke = { mode: string; points: Point[]; size: number };
export type Layer = {
  name: string;
  shade?: Shade;
  strokes: Stroke[];
  grow: number;
  soft: number;
};
export function layer(name: string, shade?: Shade): Layer {
  return { name, shade, strokes: [], grow: 0, soft: 0 };
}
export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d", { willReadFrequently: true })!;
}
export function flood(
  data: Uint8ClampedArray,
  w: number,
  x: number,
  y: number,
  t: number,
) {
  const n = data.length / 4,
    mask = new Uint8Array(n),
    queue = new Int32Array(n),
    seed = y * w + x;
  // Separate luminance from chroma. Allow gradual illumination changes
  // but stop at sharp local steps and wider antialiased boundaries.
  const lum = new Float32Array(n);
  for (let p = 0; p < n; p++)
    lum[p] =
      0.299 * data[4 * p] + 0.587 * data[4 * p + 1] + 0.114 * data[4 * p + 2];
  const edge = 4 + t * 0.28,
    hue = 3 + t * 0.52;
  let head = 0,
    tail = 1;
  queue[0] = seed;
  mask[seed] = 255;
  function visit(p: number, q: number, d: number) {
    if (mask[q]) return;
    const delta = lum[q] - lum[seed];
    if (Math.abs(delta) > t * 1.85 || Math.abs(lum[q] - lum[p]) > edge) return;
    for (let i = 0; i < 3; i++) {
      if (
        Math.abs(data[4 * q + i] - data[4 * seed + i] - delta) > hue ||
        Math.abs(data[4 * q + i] - data[4 * p + i]) > edge * 1.5
      )
        return;
    }
    // Compare both sides of a softened edge without wrapping scanlines.
    if (
      Math.abs(d) !== 1 ||
      (Math.min(p % w, q % w) > 0 && Math.max(p % w, q % w) < w - 1)
    ) {
      const a = p - d,
        b = q + d;
      if (
        a >= 0 &&
        b >= 0 &&
        a < n &&
        b < n &&
        Math.abs(lum[p] - lum[q]) > edge * 0.32 &&
        Math.abs(lum[a] - lum[b]) > edge * 1.35
      )
        return;
    }
    mask[q] = 255;
    queue[tail++] = q;
  }
  while (head < tail) {
    const p = queue[head++];
    if (p % w) visit(p, p - 1, -1);
    if (p % w < w - 1) visit(p, p + 1, 1);
    if (p >= w) visit(p, p - w, -w);
    if (p < n - w) visit(p, p + w, w);
  }
  return mask;
}
export function recolour(
  original: Uint8ClampedArray,
  out: Uint8ClampedArray,
  mask: Uint8ClampedArray,
  shade: Shade,
  settings: number[],
) {
  const [intensity, opacity, brightness, saturation] = settings,
    c = rgb(shade.hex),
    grey = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  let total = 0,
    n = 0;
  const lum = (i: number) =>
    original[i] * 0.3 + original[i + 1] * 0.59 + original[i + 2] * 0.11;
  for (let i = 0; i < mask.length; i += 4)
    if (mask[i + 3]) {
      n++;
      total += lum(i);
    }
  const avg = total / (n || 1);
  for (let i = 0; i < mask.length; i += 4) {
    const a = ((mask[i + 3] / 255) * opacity) / 100;
    if (!a) continue;
    const l = lum(i),
      delta = l - avg;
    for (let j = 0; j < 3; j++) {
      const target =
        ((grey + ((c[j] - grey) * saturation) / 100) *
          (1 + delta / (avg + 55)) *
          brightness) /
          100 +
        delta * 0.32;
      out[i + j] =
        out[i + j] * (1 - a) +
        a * ((target * intensity) / 100 + l * (1 - intensity / 100));
    }
  }
}
// Immutable stroke lists retain their masks across shade and preview changes.
const cache = new Map<
  Stroke[],
  { img: HTMLImageElement; grow: number; soft: number; mask: Uint8ClampedArray }
>();
function maskFor(img: HTMLImageElement, l: Layer, original: Uint8ClampedArray) {
  const hit = cache.get(l.strokes);
  if (hit && hit.img === img && hit.grow === l.grow && hit.soft === l.soft)
    return hit.mask;
  const w = img.width,
    h = img.height;
  let m = canvas(w, h);
  for (const { mode, points, size } of l.strokes) {
    m.globalCompositeOperation =
      mode === "Erase" ? "destination-out" : "source-over";
    if (mode === "Tap" || mode === "Sample") {
      const [x, y] = points[0],
        a = mode === "Tap" ? flood(original, w, x, y, size) : null;
      const patch = m.getImageData(0, 0, w, h);
      for (let p = 0; p < w * h; p++) {
        const u = (p % w) / w,
          v = Math.floor(p / w) / h,
          i = p * 4,
          r = original[i],
          g = original[i + 1],
          b = original[i + 2];
        if (
          a
            ? a[p]
            : u > 0.173 &&
              v < 0.52 &&
              !(u > 0.362 && u < 0.655 && v > 0.19 && v < 0.47) &&
              !(Math.hypot((u - 0.5) / 0.125, (v - 0.111) / 0.055) < 1) &&
              Math.abs(r - g) < 21 &&
              g - b > 6
        )
          patch.data[i + 3] = 255;
      }
      m.putImageData(patch, 0, 0);
    } else {
      m.beginPath();
      m.lineCap = "round";
      m.lineJoin = "round";
      m.lineWidth = size;
      points.forEach(([x, y]) => m.lineTo(x, y));
      if (mode === "Polygon" || mode === "Freehand") m.fill();
      else {
        if (points.length === 1) m.lineTo(points[0][0] + 0.1, points[0][1]);
        m.stroke();
      }
    }
  }
  if (l.grow || l.soft) {
    const a = canvas(w, h);
    a.filter = "blur(" + Math.max(l.soft, Math.abs(l.grow)) + "px)";
    a.drawImage(m.canvas, 0, 0);
    m = a;
  }
  const mask = m.getImageData(0, 0, w, h).data;
  if (l.grow)
    for (let i = 3; i < mask.length; i += 4)
      mask[i] = (mask[i] - (l.grow > 0 ? 35 : 195)) * 5;
  if (cache.size >= 4) cache.delete(cache.keys().next().value!);
  cache.set(l.strokes, { img, grow: l.grow, soft: l.soft, mask });
  return mask;
}
export function render(
  img: HTMLImageElement,
  layers: Layer[],
  settings: number[],
  outline = -1,
  split = 0,
  tint = false,
) {
  const w = img.width,
    h = img.height,
    ctx = canvas(w, h);
  ctx.drawImage(img, 0, 0);
  const frame = ctx.getImageData(0, 0, w, h),
    original = frame.data.slice();

  let focus: Uint8ClampedArray | undefined;
  layers.forEach((l, index) => {
    const mask = maskFor(img, l, original);
    if (l.shade) recolour(original, frame.data, mask, l.shade, settings);
    if (index === outline) focus = mask;
  });
  if (focus) {
    const mask = focus,
      radius = Math.max(1, Math.ceil(w / 400));
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4 + 3;
        if (mask[i] < 128) continue;
        const border =
          x < radius ||
          x >= w - radius ||
          y < radius ||
          y >= h - radius ||
          mask[i - radius * 4] < 128 ||
          mask[i + radius * 4] < 128 ||
          mask[i - radius * w * 4] < 128 ||
          mask[i + radius * w * 4] < 128;
        if (border) {
          const dash = Math.floor((x + y) / (radius * 4)) % 2 === 0;
          frame.data[i - 3] = dash ? 255 : 0;
          frame.data[i - 2] = dash ? 255 : 64;
          frame.data[i - 1] = dash ? 255 : 76;
        } else if (tint) {
          frame.data[i - 3] *= 0.45;
          frame.data[i - 2] = frame.data[i - 2] * 0.45 + 119;
          frame.data[i - 1] = frame.data[i - 1] * 0.45 + 135;
        }
      }
  }
  ctx.putImageData(frame, 0, 0);
  if (split) ctx.drawImage(img, 0, 0, w * split, h, 0, 0, w * split, h);
  return ctx.canvas;
}
