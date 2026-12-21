import { it, expect } from "vitest";
import { polygonOutline, flood, recolour } from "./paint";
import { demo } from "./store";
import { matches, shades } from "./store";
it("finds every member of each family, including aliases", () => {
  for (const family of new Set(shades.map((s) => s.family))) {
    const expected = shades.filter((s) => s.family === family);
    expect(
      shades.filter((s) => matches(s, "  " + family.toUpperCase() + " ")),
    ).toEqual(expected);
  }
  for (const q of [
    "green",
    "red",
    "gray",
    "violet",
    "cream",
    "off-white",
    "সবুজ",
    "लाल",
  ])
    expect(shades.filter((s) => matches(s, q))).toHaveLength(20);
});
it("follows soft shading and stops at a low-contrast edge", () => {
  const values = Array.from({ length: 51 }, (_, i) => 100 + i);
  values.push(130, 130, 130);
  const pixels = new Uint8ClampedArray(values.flatMap((v) => [v, v, v, 255]));
  const area = flood(pixels, values.length, 0, 0, 35);
  expect(area[50]).toBe(255);
  expect(area[51]).toBe(0);
});
it("stops at disconnected areas", () => {
  expect([
    ...flood(
      new Uint8ClampedArray([9, 9, 9, 255, 99, 99, 99, 255, 9, 9, 9, 255]),
      3,
      0,
      0,
      20,
    ),
  ]).toEqual([255, 0, 0]);
});
it("keeps a smooth patch of sunlight while excluding a sharp frame", () => {
  const values = [
    ...Array.from({ length: 26 }, (_, i) => 70 + 5 * i),
    ...Array.from({ length: 26 }, (_, i) => 195 - i * 5),
    105,
  ];
  const pixels = new Uint8ClampedArray(
    values.flatMap((v) => [v, v, v - 20, 255]),
  );
  const mask = flood(pixels, values.length, 0, 0, 50);
  expect(mask.slice(0, -1).every(Boolean)).toBe(true);
  expect(mask.at(-1)).toBe(0);
});
it("keeps wall, ceiling and excluded furniture independent", () => {
  const a = new Uint8ClampedArray(12).fill(100),
    b = a.slice(),
    m = new Uint8ClampedArray(12);
  m[3] = 255;
  recolour(a, b, m, demo[1], [100, 100, 100, 100]);
  const wall = b.slice(0, 3);
  m[3] = 0;
  m[7] = 255;
  recolour(a, b, m, demo[2], [100, 100, 100, 100]);
  expect(b.slice(0, 3)).toEqual(wall);
  expect(b[0]).toBe(214);
  expect(b[4]).toBe(132);
  expect(b.slice(8)).toEqual(a.slice(8));
});
it("distinguishes a subtle corner from gradual shading at default tolerance", () => {
  const values = [100, 102, 104, 106, 108, 117, 119, 121, 123];
  const pixels = new Uint8ClampedArray(values.flatMap((v) => [v, v, v, 255]));
  expect([...flood(pixels, values.length, 2, 0, 50)]).toEqual([
    255, 255, 255, 255, 255, 0, 0, 0, 0,
  ]);
});

it("untangles the fourth corner without changing tap order or flattening concave walls", () => {
  const tl = [208, 4],
    tr = [366, 16],
    bl = [216, 326],
    br = [347, 308];
  const taps = [tl, tr, bl, br];
  expect(polygonOutline(taps)).toEqual([tl, tr, br, bl]);
  expect(taps).toEqual([tl, tr, bl, br]);
  const inset = [tl, tr, br, [280, 150], bl];
  expect(polygonOutline(inset)).toEqual(inset);
});

it("stops tap selection at protected objects even on identical colours", () => {
  const pixels = new Uint8ClampedArray(20).fill(180);
  expect([
    ...flood(pixels, 5, 0, 0, 50, new Uint8Array([0, 0, 1, 0, 0])),
  ]).toEqual([255, 255, 0, 0, 0]);
});
