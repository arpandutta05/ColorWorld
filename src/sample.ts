// Coordinates are relative to the bundled 1536 x 1024 room only.
// Trace the silhouette rather than classifying the colour of sunlit plaster.
const wall = `M260 0 L770 0 V50 L759 54
 C665 59 581 88 581 125 C581 181 958 181 958 126
 C958 87 869 58 783 54 L777 50 V0 H1536 V632
 L1519 622 Q1537 607 1473 606
 L1471 495 L1442 495 L1440 606
 Q1375 604 1392 623 Q1357 632 1361 705 L1361 772 L1355 772
 Q1355 597 1343 590 Q1330 580 1245 564
 L1266 515 Q1269 506 1256 510 L1171 529 L1157 523 L1156 520
 L1099 506 Q1094 505 1096 532 L1072 536 L1026 517 Q1021 515 1016 540
 Q890 545 796 537 Q786 535 783 552 L775 539 L766 535 L764 546
 L760 526 L758 527 L756 538 L745 530 L748 537 L737 537
 Q678 542 633 539 L630 525 Q628 521 616 526 L565 538 L501 530
 L494 504 Q492 498 485 502 L431 523 L341 508 Q331 506 338 518
 L359 562 Q314 546 266 585 L265 292 Z
 M557 196 H1006 V481 H557 Z`;

export function sampleMask(
  ctx: CanvasRenderingContext2D,
  data: Uint8ClampedArray,
) {
  const { width: w, height: h } = ctx.canvas;
  ctx.save();
  ctx.scale(w / 1536, h / 1024);
  ctx.fill(new Path2D(wall), "evenodd");
  ctx.restore();
  // Inside the canopy the wall shows through fine gaps between branches.
  // Keep smooth olive background pixels and reject dark or warm leaf detail.
  const patch = ctx.getImageData(0, 0, w, h);
  for (let y = 0; y < h * 0.49; y++)
    for (let x = Math.floor(w * 0.73); x < w; x++) {
      const u = (x * 1536) / w,
        v = (y * 1024) / h;
      if (
        v > 496 ||
        (v > 435 && u < 1410) ||
        (v > 342 && u < 1205) ||
        (v > 390 && u < 1270) ||
        (v < 166 && u < 1160)
      )
        continue;
      const i = (y * w + x) * 4;
      if (!patch.data[i + 3]) continue;
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      const distance = Math.max(
        Math.abs(r - g - 5) - 6,
        Math.abs(g - b - 28) - 12,
        43 - g,
      );
      patch.data[i + 3] = 255 - distance * 42;
    }
  ctx.putImageData(patch, 0, 0);
}
