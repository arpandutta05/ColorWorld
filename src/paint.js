import { rgb } from "./store";
import { sampleMask } from "./sample";
export function layer(name, shade) {
  return { name, shade, strokes: [], grow: 0, soft: 1 };
}
export function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d", { willReadFrequently: true });
}
export function flood(data, w, x, y, t, excluded) {
  const n = data.length / 4,
    mask = new Uint8Array(n),
    queue = new Int32Array(n),
    seed = y * w + x;
  if (excluded?.[seed]) return mask;
  // Separate luminance from chroma. Allow gradual illumination changes
  // but stop at sharp local steps and wider antialiased boundaries.
  const lum = new Float32Array(n);
  for (let p = 0; p < n; p++)
    lum[p] =
      0.299 * data[4 * p] + 0.587 * data[4 * p + 1] + 0.114 * data[4 * p + 2];
  const edge = 5 + t * 0.22,
    hue = 3 + t * 0.29;
  // Close tiny gaps in object contours before growing the main region.
  // Restore fine boundary pixels afterwards, with bounded propagation.
  const h = n / w,
    barrier = new Uint8Array(n);
  const radius = Math.min(4, Math.floor(Math.min(w, h) / 180));
  let limit = n;
  if (radius) {
    for (let j = 1; j < h - 1; j++)
      for (let i = 1; i < w - 1; i++) {
        const p = j * w + i;
        if (
          Math.abs(lum[p - 1] - lum[p + 1]) < edge * 1.45 &&
          Math.abs(lum[p - w] - lum[p + w]) < edge * 1.45
        )
          continue;
        for (
          let row = Math.max(0, j - radius);
          row <= Math.min(h - 1, j + radius);
          row++
        ) {
          barrier.fill(
            1,
            row * w + Math.max(0, i - radius),
            row * w + Math.min(w, i + radius + 1),
          );
        }
      }
  }
  let head = 0,
    tail = 1;
  queue[0] = seed;
  mask[seed] = 255;
  function visit(p, q, d) {
    if (excluded?.[q] || mask[q] || (limit === n && barrier[q])) return;
    const delta = lum[q] - lum[seed];
    // Smooth highlights can be much brighter than the seed. Keep the local
    // edge limit tight while extending only the allowed illumination range.
    if (Math.abs(delta) > t * 2.9 || Math.abs(lum[q] - lum[p]) > edge) return;
    const lightScale = (lum[q] + 55) / (lum[seed] + 55);
    for (let i = 0; i < 3; i++) {
      if (
        Math.min(
          Math.abs(data[4 * q + i] - data[4 * seed + i] - delta),
          Math.abs(
            data[4 * q + i] -
              lum[q] -
              (data[4 * seed + i] - lum[seed]) * lightScale,
          ),
        ) > hue ||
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
    // A small abrupt step between flat planes is distinct from a steady gradient.
    const horizontal = Math.abs(d) === 1 && w > 1;
    if (
      horizontal
        ? Math.min(p % w, q % w) > 0 && Math.max(p % w, q % w) < w - 1
        : Math.min(p, q) >= w && Math.max(p, q) < n - w
    ) {
      const jump = Math.abs(lum[q] - lum[p]);
      const slope = Math.max(
        Math.abs(lum[p] - lum[p - d]),
        Math.abs(lum[q + d] - lum[q]),
      );
      if (jump > edge * 0.42 + slope) return;
    }
    mask[q] = 255;
    queue[tail++] = q;
  }
  function spread() {
    while (head < tail && head < limit) {
      const p = queue[head++];
      if (p % w) visit(p, p - 1, -1);
      if (p % w < w - 1) visit(p, p + 1, 1);
      if (p >= w) visit(p, p - w, -w);
      if (p < n - w) visit(p, p + w, w);
    }
  }
  spread();
  if (radius) {
    head = 0;
    for (let pass = 0; pass < radius * 2 + 3 && head < tail; pass++) {
      limit = tail;
      spread();
    }
    // Recover small enclosed glints without crossing into connected objects.
    barrier.fill(0);
    const maxArea = Math.max(30, Math.round(n * 0.00085));
    for (let start = 0; start < n; start++) {
      if (mask[start] || barrier[start]) continue;
      head = 0;
      tail = 1;
      queue[0] = start;
      barrier[start] = 1;
      let highlight = true;
      while (head < tail) {
        const p = queue[head++];
        if (
          p < w ||
          p >= n - w ||
          p % w === 0 ||
          p % w === w - 1 ||
          lum[p] < lum[seed] - 8
        )
          highlight = false;
        if (p % w) enqueue(p - 1);
        if (p % w < w - 1) enqueue(p + 1);
        if (p >= w) enqueue(p - w);
        if (p < n - w) enqueue(p + w);
      }
      if (highlight && tail <= maxArea)
        for (let i = 0; i < tail; i++) mask[queue[i]] = 255;
    }
  }
  function enqueue(p) {
    if (mask[p] || barrier[p]) return;
    barrier[p] = 1;
    queue[tail++] = p;
  }
  return mask;
}
export function recolour(original, out, mask, shade, settings) {
  const [intensity, opacity, brightness, saturation] = settings,
    c = rgb(shade.hex),
    grey = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  let total = 0,
    n = 0;
  const lum = (i) =>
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
const cache = new Map();
function maskFor(img, l, original) {
  const hit = cache.get(l.strokes);
  if (hit && hit.img === img && hit.grow === l.grow && hit.soft === l.soft)
    return hit.mask;
  const w = img.width,
    h = img.height;
  let m = canvas(w, h);
  for (const { mode, points, size, blocked } of l.strokes) {
    m.globalCompositeOperation =
      mode === "Erase" ? "destination-out" : "source-over";
    if (mode === "Sample") {
      sampleMask(m, original);
    } else if (mode === "Tap") {
      const [x, y] = points[0];
      const patch = m.getImageData(0, 0, w, h);
      if (patch.data[(y * w + x) * 4 + 3] >= 128) continue;
      let excluded = blocked;
      if (blocked === "sample") {
        const wall = canvas(w, h);
        sampleMask(wall, original);
        const pixels = wall.getImageData(0, 0, w, h).data;
        excluded = new Uint8Array(w * h);
        for (let i = 0; i < excluded.length; i++)
          excluded[i] = pixels[4 * i + 3] < 128 ? 1 : 0;
      }
      const a = flood(original, w, x, y, size, excluded);
      for (let p = 0; p < w * h; p++) {
        if (a[p] && !excluded?.[p]) patch.data[p * 4 + 3] = 255;
      }
      m.putImageData(patch, 0, 0);
    } else {
      const base = m;
      if (blocked) m = canvas(w, h);
      m.beginPath();
      m.lineCap = "round";
      m.lineJoin = "round";
      m.lineWidth = size;
      points.forEach(([x, y]) => m.lineTo(x, y));
      if (mode === "Polygon" || mode === "Freehand") m.fill();
      else {
        if (points.every(([x, y]) => x === points[0][0] && y === points[0][1]))
          m.lineTo(points[0][0] + 0.1, points[0][1]);
        m.stroke();
      }
      if (blocked) {
        if (blocked === "sample") {
          const wall = canvas(w, h);
          sampleMask(wall, original);
          m.globalCompositeOperation = "destination-in";
          m.drawImage(wall.canvas, 0, 0);
        } else {
          const patch = m.getImageData(0, 0, w, h);
          for (let i = 0; i < blocked.length; i++)
            if (blocked[i]) patch.data[4 * i + 3] = 0;
          m.putImageData(patch, 0, 0);
        }
        base.drawImage(m.canvas, 0, 0);
        m = base;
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
  // Keep softened or expanded selection edges off protected objects.
  const guard = l.strokes[0]?.blocked;
  if (
    guard &&
    l.strokes.every((s) => s.mode === "Erase" || s.blocked === guard)
  ) {
    if (guard === "sample") {
      const wall = canvas(w, h);
      sampleMask(wall, original);
      const limit = wall.getImageData(0, 0, w, h).data;
      for (let i = 3; i < mask.length; i += 4)
        mask[i] = Math.min(mask[i], limit[i]);
    } else {
      for (let p = 0; p < guard.length; p++) if (guard[p]) mask[p * 4 + 3] = 0;
    }
  }
  if (cache.size >= 4) cache.delete(cache.keys().next().value);
  cache.set(l.strokes, { img, grow: l.grow, soft: l.soft, mask });
  return mask;
}
export function surfaceAt(img, layers, [x, y]) {
  const ctx = canvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  const pixels = ctx.getImageData(0, 0, img.width, img.height).data;
  for (let i = layers.length - 1; i >= 0; i--) {
    if (maskFor(img, layers[i], pixels)[(y * img.width + x) * 4 + 3] >= 128)
      return i;
  }
  return -1;
}
export function render(
  img,
  layers,
  settings,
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
  let focus;
  layers.forEach((l, index) => {
    if (tint && index !== outline) return;
    const mask = maskFor(img, l, original);
    if (!tint && l.shade)
      recolour(original, frame.data, mask, l.shade, settings);
    if (index === outline) focus = mask;
  });
  if (focus) {
    const mask = focus,
      radius = Math.max(1, Math.ceil(w / 400));
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4 + 3;
        if (tint) {
          const a = mask[i] / 255;
          for (let j = 0; j < 3; j++)
            frame.data[i - 3 + j] =
              original[i - 3 + j] * (0.45 - 0.15 * a) +
              a * (j === 0 ? 0 : j === 1 ? 165 : 178);
          continue;
        }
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
        }
      }
  }
  ctx.putImageData(frame, 0, 0);
  compare(ctx, img, split);
  return ctx.canvas;
}
export function compare(ctx, img, split) {
  if (!split) return;
  const x = Math.round(img.width * split),
    h = img.height;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, x, h);
  ctx.clip();
  ctx.clearRect(0, 0, x, h);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
  if (split >= 1) return;
  const unit = Math.max(1, img.width / 700);
  ctx.save();
  ctx.fillStyle = "#fff";
  ctx.fillRect(x - unit, 0, 2 * unit, h);
  ctx.font = "bold " + 14 * unit + "px sans-serif";
  for (const [label, left] of [
    ["Before", 10 * unit],
    ["After", img.width - 80 * unit],
  ]) {
    if (label === "Before" ? x < 85 * unit : img.width - x < 85 * unit)
      continue;
    ctx.fillStyle = "#000b";
    ctx.fillRect(left, 10 * unit, 70 * unit, 26 * unit);
    ctx.fillStyle = "white";
    ctx.fillText(label, left + 9 * unit, 28 * unit);
  }
  ctx.restore();
}

// Reverse the section between crossing edges. Each reversal shortens the
// perimeter and keeps the first corner fixed. Leave concave outlines intact.
export function polygonOutline(points) {
  const path = points.slice();
  const side = ([x, y], [u, v], [a, b]) =>
    (u - x) * (b - y) - (v - y) * (a - x);
  const n = path.length;
  restart: while (true) {
    for (let i = 0; i < n - 2; i++) {
      const a = path[i],
        b = path[i + 1];
      for (let j = i + 2; j < n; j++) {
        const c = path[j],
          d = path[(j + 1) % n];
        if (
          side(a, b, c) * side(a, b, d) < 0 &&
          side(c, d, a) * side(c, d, b) < 0
        ) {
          for (let l = i + 1, r = j; l < r; l++, r--)
            [path[l], path[r]] = [path[r], path[l]];
          continue restart;
        }
      }
    }
    return path;
  }
}
