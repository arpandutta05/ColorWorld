// Inlined by Vite so the first frame never waits for React or an image request.
(() => {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.matches || document.hidden || matchMedia("print").matches) return;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.id = "paint-intro";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;z-index:1000;pointer-events:none;background:#fffaf0";
  const w = innerWidth,
    h = innerHeight;
  const scale = Math.min(devicePixelRatio, 1.5, Math.sqrt(1600000 / (w * h)));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  ctx.scale(scale, scale);
  const tau = Math.PI * 2;
  let seed = 75;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Rounded lobes and narrow fingers of paint, with smaller airborne drops.
  const paints = [
    ["#ffbd09", 0.13, 0.13, 0],
    ["#00b68b", 0.88, 0.82, 40],
    ["#ff5b18", 0.49, 0.06, 85],
    ["#009ee8", 0.16, 0.88, 120],
    ["#ee2856", 0.9, 0.18, 155],
    ["#8037cd", 0.55, 0.92, 200],
    ["#ee2388", 0.13, 0.51, 245],
    ["#3632ad", 0.55, 0.49, 295],
  ].map(([colour, x, y, delay]) => {
    const edge = new Path2D(),
      dots = [];
    const point = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
    edge.moveTo(0.79, 0);
    for (let i = 0; i < 21; i++) {
      const a = (i * tau) / 21,
        b = ((i + 1) * tau) / 21,
        mid = (a + b) / 2;
      const tip = 0.84 + random() ** 2 * 0.74;
      edge.bezierCurveTo(
        ...point(a + 0.08, 0.84),
        ...point(mid - 0.06, tip),
        ...point(mid, tip),
      );
      edge.bezierCurveTo(
        ...point(mid + 0.06, tip),
        ...point(b - 0.1, 0.73),
        ...point(b, 0.79),
      );
      dots.push([mid, tip + 0.12 + random() * 0.55, 0.012 + random() * 0.053]);
      dots.push([a, 1.12 + random() * 0.75, 0.008 + random() * 0.024]);
    }
    edge.closePath();
    return { colour, x: w < h ? y : x, y: w < h ? x : y, delay, edge, dots };
  });
  // Hand-lettered brush strokes in a shared 300-unit coordinate system.
  const lettering = new Path2D(`
    M18 42 C-1 11 74 -4 104 18 C144 48 79 117 24 102
    C-4 94 14 73 38 74 L36 79 C8 83 20 98 48 91
    C86 82 120 33 88 21 C60 10 15 27 22 40 Z
    M55 23 Q73 17 68 30 Q48 67 39 98 Q24 108 24 95 Q33 60 55 23 Z
    M109 55 Q128 44 121 58 C97 105 118 91 137 53
    Q154 44 150 55 C128 106 150 82 165 62 L167 66
    C151 98 124 110 127 84 C102 114 85 98 109 55 Z
    M175 24 Q194 13 190 25 C180 43 155 93 168 89
    Q180 85 198 58 L200 65 C180 106 139 119 154 73 Q162 46 175 24 Z
    M209 20 Q228 10 224 22 C214 41 188 94 202 89
    Q214 84 229 62 L231 67 C211 105 173 117 188 71 Q196 42 209 20 Z
    M140 45 Q180 33 244 38 L240 42 Q176 44 139 55 Q133 53 140 45 Z
  `);
  const finalLetter = new Path2D(`
    M259 58 C243 34 207 76 218 95 C226 107 242 93 249 84
    C246 109 274 103 293 67 L290 64 C264 98 254 100 274 57
    Q270 49 259 58 Z
    M255 63 C255 71 227 103 231 84 C235 69 253 52 255 63 Z
  `);
  const underline = new Path2D(
    "M28 122 Q115 95 270 112 Q198 110 119 120 Q163 114 207 116 Q130 118 39 132 Z",
  );
  const start = performance.now();
  const clamp = (n) => Math.max(0, Math.min(1, n));
  function remove() {
    canvas.remove();
    window.removeEventListener("pointerdown", remove);
    window.removeEventListener("keydown", remove);
    window.removeEventListener("pagehide", remove);
  }
  window.addEventListener("pointerdown", remove);
  window.addEventListener("keydown", remove);
  window.addEventListener("pagehide", remove);
  document.body.prepend(canvas);
  setTimeout(remove, 1750);
  function draw(now) {
    const t = now - start;
    if (!canvas.isConnected || motion.matches || t >= 1450 || innerWidth !== w)
      return remove();
    ctx.clearRect(0, 0, w, h);
    canvas.style.opacity = 1 - clamp((t - 1050) / 400);
    for (const { colour, x, y, delay, edge, dots } of paints) {
      const p = clamp((t - delay) / 540);
      if (!p) continue;
      const flight = (1 - p) ** 3;
      const radius = Math.max(w * 0.25, h * 0.245) * (1 - flight);
      const cx = x * w + (x < 0.5 ? -1 : 1) * flight * w * 0.41;
      const cy =
        y * h +
        (y - 0.5) * flight * h -
        0.1 * h * Math.sin(Math.PI * p) +
        0.025 * h * clamp((t - delay - 500) / 800);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((x - 0.5) * flight);
      ctx.scale(radius * (w < h ? 1.04 : 1), radius * (w < h ? 1 : 1.08));
      const paint = ctx.createRadialGradient(-0.35, -0.38, 0.04, 0, 0, 1.5);
      const rgb = parseInt(colour.slice(1), 16);
      const shade = (mix) =>
        "rgb(" +
        [16, 8, 0]
          .map((shift) =>
            Math.round(
              ((rgb >> shift) & 255) * (1 - Math.abs(mix)) +
                255 * Math.max(0, mix),
            ),
          )
          .join(",") +
        ")";
      paint.addColorStop(0, shade(0.16));
      paint.addColorStop(0.57, colour);
      paint.addColorStop(1, shade(-0.22));
      ctx.fillStyle = paint;
      ctx.fill(edge);
      ctx.fillStyle = colour;
      for (const [a, r, s] of dots) {
        const d = r + 0.35 * flight;
        ctx.beginPath();
        ctx.ellipse(
          Math.cos(a) * d,
          Math.sin(a) * d + 0.23 * ((t - delay) / 1100) ** 2,
          s * (1 + 3 * flight),
          s,
          a,
          0,
          tau,
        );
        ctx.fill();
      }
      ctx.restore();
    }
    const show = clamp((t - 330) / 240);
    if (show) {
      const unit = Math.min(w / 390, h / 285, 1.95);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.globalAlpha = show;
      ctx.scale(unit, unit);
      const halo = ctx.createRadialGradient(0, 0, 30, 0, 0, 205);
      halo.addColorStop(0, "#1c106694");
      halo.addColorStop(1, "#21106400");
      ctx.fillStyle = halo;
      ctx.fillRect(-205, -205, 410, 410);
      ctx.save();
      ctx.translate(0, -19 + 12 * (1 - show) ** 2);
      ctx.rotate(-0.065);
      ctx.scale(1 - 0.12 * (1 - show) ** 3, 1 - 0.12 * (1 - show) ** 3);
      ctx.translate(-150, -56);
      ctx.fillStyle = "#23105e55";
      ctx.translate(0, 3);
      ctx.fill(lettering);
      ctx.fill(finalLetter, "evenodd");
      ctx.translate(0, -3);
      ctx.fillStyle = "#fffdf1";
      ctx.fill(lettering);
      ctx.fill(finalLetter, "evenodd");
      ctx.fillStyle = "#ffda50";
      ctx.beginPath();
      ctx.rect(0, 100, 300 * clamp((t - 480) / 275), 40);
      ctx.clip();
      ctx.fill(underline);
      ctx.restore();
      ctx.globalAlpha = clamp((t - 520) / 165);
      ctx.textAlign = "center";
      ctx.font = "800 17px Arial, sans-serif";
      ctx.fillStyle = "white";
      const label = "COLOUR WORLD";
      for (let i = 0; i < label.length; i++)
        ctx.fillText(label[i], (i - 5.5) * 19, 94);
      ctx.restore();
    }
    requestAnimationFrame(draw);
  }
  draw(start);
})();
