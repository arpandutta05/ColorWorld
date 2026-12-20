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
    stack = [y * w + x],
    seed = stack[0];
  while (stack.length) {
    const p = stack.pop()!;
    if (
      mask[p] ||
      [0, 1, 2].some((i) => Math.abs(data[4 * p + i] - data[4 * seed + i]) > t)
    )
      continue;
    mask[p] = 255;
    if (p % w) stack.push(p - 1);
    if (p % w < w - 1) stack.push(p + 1);
    if (p >= w) stack.push(p - w);
    if (p < n - w) stack.push(p + w);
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
export function render(
  img: HTMLImageElement,
  layers: Layer[],
  settings: number[],
  outline = -1,
  split = 0,
) {
  const w = img.width,
    h = img.height,
    ctx = canvas(w, h);
  ctx.drawImage(img, 0, 0);
  const frame = ctx.getImageData(0, 0, w, h),
    original = frame.data.slice();
  layers.forEach((l, index) => {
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
    if (l.shade) recolour(original, frame.data, mask, l.shade, settings);
    if (index === outline)
      for (let i = 3; i < mask.length; i += 4)
        if (
          mask[i] > 128 &&
          [4, -4, w * 4, -w * 4].some((d) => mask[i + d] < 128)
        )
          frame.data.set([0, 245, 222], i - 3);
  });
  ctx.putImageData(frame, 0, 0);
  if (split) ctx.drawImage(img, 0, 0, w * split, h, 0, 0, w * split, h);
  return ctx.canvas;
}
