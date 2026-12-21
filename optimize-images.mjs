import sharp from "sharp";
import { statSync } from "node:fs";
async function encode(source, target, width, quality) {
  const output = statSync(target, { throwIfNoEntry: false });
  if (
    output &&
    output.mtimeMs >
      Math.max(
        statSync(source).mtimeMs,
        statSync("optimize-images.mjs").mtimeMs,
      )
  )
    return;
  await sharp(source)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality })
    .toFile(target);
}
await Promise.all([
  encode("public/room.png", "public/room-preview.webp", 1536, 91),
  encode("public/AD_logo.png", "public/ad-small.webp", 160, 90),
]);
